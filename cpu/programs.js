// Example programs. The first is ../test-program.hex, written as assembly.
globalThis.PROGRAMS = [
  {
    name: "All seven instructions",
    about: "The test program from the project: three loops, and every instruction runs.",
    code: `loop: LDA A
      XOR B
      ADD A
      STA A
      LDA A
      DIV B
      ADD C
      STA C
      ISZ i      ; skips the jump when i reaches 0
      BUN loop
stop: BUN stop
A:    15
B:    5
C:    0
i:    -3`,
  },
  {
    name: "Multiply 6 × 7",
    about: "There is no multiply instruction, so add 6 to the total seven times.",
    code: `loop:  LDA total
       ADD six
       STA total
       ISZ i       ; counts -7 up to 0
       BUN loop
stop:  BUN stop
total: 0
six:   6
i:     -7`,
  },
  {
    name: "Fibonacci",
    about: "Each number is the sum of the two before it. Watch b.",
    code: `loop: LDA a
      ADD b
      STA next
      LDA b
      STA a
      LDA next
      STA b
      ISZ i
      BUN loop
stop: BUN stop
a:    0
b:    1
next: 0
i:    -10`,
  },
  {
    name: "Swap with XOR",
    about: "Swaps two values without a third variable, using XOR three times.",
    code: `      LDA a
      XOR b
      STA a
      XOR b       ; gives the old a
      STA b
      XOR a       ; gives the old b
      STA a
stop: BUN stop
a:    1234
b:    5678`,
  },
];
