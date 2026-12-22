// The CPU in ../cpu.circ as a clock-by-clock model. Signal names and equations
// are the ones in the circuit's control unit. No page code here, so test.mjs
// can run it in Node.
{
  const OPS = ["XOR", "ADD", "LDA", "STA", "BUN", "DIV", "ISZ"];
  const BUS = ["", "MEM", "AR", "PC", "DR", "AC", "IR", "TR"]; // inputs of the bus multiplexer
  const ALU = ["", "DR", "AC + DR", "DR - AC", "AC x DR", "AC / DR", "NOT DR", "AC XOR DR"];
  const REGS = ["AR", "PC", "DR", "AC", "IR", "TR"];

  function create(words = []) {
    const mem = new Uint16Array(256);
    mem.set(words);
    return { AR: 0, PC: 0, DR: 0, AC: 0, IR: 0, TR: 0, T: 0, cycles: 0, mem };
  }

  const opcode = (word) => word >> 12;
  const address = (word) => (word >> 4) & 0xff;

  /** The control unit: every signal from the opcode, the time step and "is DR zero?". */
  function control(s) {
    const D = (n) => opcode(s.IR) === n;
    const T = (n) => s.T === n;
    const RD3 = T(3) && (D(0) || D(1) || D(2) || D(5) || D(6));
    const EX4 = T(4) && (D(0) || D(1) || D(2) || D(5));
    const ST3 = T(3) && D(3);
    const BR3 = T(3) && D(4);
    const IN4 = T(4) && D(6);
    const WB5 = T(5) && D(6);
    const SKP = WB5 && s.DR === 0;
    const bits = (b0, b1, b2) => (b0 ? 1 : 0) | (b1 ? 2 : 0) | (b2 ? 4 : 0);
    return {
      LD_AR: T(0) || T(2),
      SEL_AR: T(2),
      LD_PC: BR3,
      INC_PC: T(1) || SKP,
      LD_DR: RD3,
      INC_DR: IN4,
      LD_AC: EX4,
      LD_IR: T(1),
      READ: T(1) || RD3,
      WRITE: ST3 || WB5,
      CLR_SC: ST3 || BR3 || EX4 || WB5,
      BUS: bits(T(0) || T(1) || RD3 || ST3, T(0) || T(2) || BR3, T(2) || ST3 || WB5),
      ALU: bits(D(0) || D(2) || D(5), D(0) || D(1), D(0) || D(5)),
    };
  }

  function busValue(s, c) {
    const from = BUS[c.BUS];
    if (!from) return 0;
    return from === "MEM" ? (c.READ ? s.mem[s.AR] : 0) : s[from];
  }

  function alu(s, op) {
    const { AC, DR } = s;
    // Logisim's divider is unsigned and treats a divisor of 0 as 1.
    const r = [0, DR, AC + DR, DR - AC, AC * DR, Math.floor(AC / (DR || 1)), ~DR, AC ^ DR][op];
    return r & 0xffff;
  }

  /** One rising clock edge. Every register reads the old values, then all change together. */
  function clock(s) {
    const c = control(s);
    const bus = busValue(s, c);
    const n = { ...s, cycles: s.cycles + 1 };
    if (c.LD_AR) n.AR = c.SEL_AR ? address(s.IR) : bus & 0xff;
    if (c.LD_PC) n.PC = bus & 0xff;
    else if (c.INC_PC) n.PC = (s.PC + 1) & 0xff;
    if (c.LD_DR) n.DR = bus;
    else if (c.INC_DR) n.DR = (s.DR + 1) & 0xffff;
    if (c.LD_AC) n.AC = alu(s, c.ALU);
    if (c.LD_IR) n.IR = bus;
    if (c.WRITE) {
      n.mem = s.mem.slice();
      n.mem[s.AR] = bus;
    }
    n.T = c.CLR_SC ? 0 : (s.T + 1) & 7;
    return n;
  }

  /** True at the start of an instruction that jumps to itself: how these programs stop. */
  const stopped = (s) => s.T === 0 && opcode(s.mem[s.PC]) === 4 && address(s.mem[s.PC]) === s.PC;

  /** The register transfers this step makes, and the same in words. */
  function explain(s) {
    const op = opcode(s.IR);
    const name = OPS[op];
    switch (s.T) {
      case 0:
        return ["AR ← PC", "Point memory at the next instruction."];
      case 1:
        return ["IR ← M[AR], PC ← PC + 1", "Fetch the instruction, and move the program counter on."];
      case 2:
        return ["AR ← IR(11–4)", `Decode ${name ?? "the opcode"}, and point memory at its address.`];
      case 3:
        if (name === "STA") return ["M[AR] ← AC", "Store the accumulator in memory. Done."];
        if (name === "BUN") return ["PC ← AR", "Jump: the address goes into the program counter. Done."];
        if (name) return ["DR ← M[AR]", "Read the operand from memory."];
        break;
      case 4:
        if (name === "ISZ") return ["DR ← DR + 1", "Add 1 to the value."];
        if (name === "LDA") return ["AC ← DR", "The ALU passes DR straight through. Done."];
        if (name === "ADD") return ["AC ← AC + DR", "The ALU adds. Done."];
        if (name === "XOR") return ["AC ← AC ⊕ DR", "The ALU compares the bits: 1 where they differ. Done."];
        if (name === "DIV") return ["AC ← AC ÷ DR", "The ALU divides, dropping the remainder. Done."];
        break;
      case 5:
        if (name === "ISZ")
          return s.DR === 0
            ? ["M[AR] ← DR, PC ← PC + 1", "Write it back. It reached 0, so skip the next instruction. Done."]
            : ["M[AR] ← DR", "Write it back. It isn’t 0, so nothing is skipped. Done."];
    }
    return ["nothing", `Opcode ${op} isn’t an instruction, so the CPU idles until T wraps to 0.`];
  }

  const hex = (v, n = 4) => v.toString(16).toUpperCase().padStart(n, "0");
  const signed = (v) => (v > 0x7fff ? v - 0x10000 : v);

  /**
   * Assembles text. One word per line: "label: OP target" or "label: number",
   * with ; for comments. Returns { words, lines, labels, errors }.
   */
  function assemble(text) {
    const errors = [];
    const labels = new Map();
    const lines = [];
    let shown = ""; // a label waiting for its word, as typed
    const num = (t) => (/^-?(0x[0-9a-f]+|\d+)$/i.test(t) ? (t[0] === "-" ? -Number(t.slice(1)) : Number(t)) : null);
    text.split(/\r?\n/).forEach((raw, i) => {
      let code = raw.replace(/;.*/, "").trim();
      const m = code.match(/^([a-z_]\w*)\s*:\s*(.*)$/i);
      if (m) {
        const key = m[1].toLowerCase();
        if (labels.has(key)) errors.push({ line: i + 1, message: `“${m[1]}” is already used as a label` });
        labels.set(key, lines.length);
        shown = m[1];
        code = m[2];
      }
      if (!code) return;
      lines.push({ line: i + 1, code, label: shown });
      shown = "";
    });
    if (lines.length > 256) errors.push({ line: lines[256].line, message: "Memory holds 256 words, and this is more" });
    const words = lines.slice(0, 256).map(({ line, code }) => {
      const bad = (message) => (errors.push({ line, message }), 0);
      const [head, target, ...rest] = code.split(/\s+/);
      const value = num(head);
      if (value !== null) {
        if (target) return bad(`Nothing should follow the number ${head}`);
        if (value < -32768 || value > 65535) return bad(`${head} doesn’t fit in 16 bits`);
        return value & 0xffff;
      }
      const op = OPS.indexOf(head.toUpperCase());
      if (op < 0) return bad(`“${head}” isn’t an instruction. Use ${OPS.join(", ")}, or a number`);
      if (!target) return bad(`${head.toUpperCase()} needs a label or an address`);
      if (rest.length) return bad(`${head.toUpperCase()} takes one target`);
      const at = num(target) ?? labels.get(target.toLowerCase());
      if (at === undefined) return bad(`There is no label “${target}”`);
      if (at < 0 || at > 255) return bad(`Addresses run from 0 to 255`);
      return (op << 12) | (at << 4);
    });
    errors.sort((a, b) => a.line - b.line);
    return { words, lines: lines.slice(0, 256), labels, errors };
  }

  /** A memory image that Logisim's "Load Image" reads. */
  const logisimImage = (words) => "v2.0 raw\n" + Array.from(words, (w) => w.toString(16)).join(" ") + "\n";

  globalThis.CPU = { OPS, BUS, ALU, REGS, create, control, busValue, alu, clock, stopped, explain, hex, signed, assemble, logisimImage, opcode, address };
}
