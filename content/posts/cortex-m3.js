export const cortexM3 = {
  slug: 'bare-metal-cortex-m3',
  title: 'bare-metal cortex-m3',
  date: '2026-11-22',
  stage: 'tree',
  tags: ['embedded', 'arm', 'qemu'],
  summary: 'linker script, vector table and startup code, with no hal and no rtos.',
  body: [
    'i wanted to see what happens between power-on and <code>main()</code>. so i wrote it all: linker script, vector table, startup code, a uart driver and a timer interrupt.',
    '<h2>boot</h2>',
    'the core reads the stack pointer and reset handler from address zero. the reset handler copies <code>.data</code> from flash to ram, zeroes <code>.bss</code>, then calls main.',
    {
      lang: 'c',
      code: `void Reset_Handler(void) {
  copy_data();  // flash -> ram
  zero_bss();
  main();
}`,
    },
    '<h2>debug</h2>',
    'qemu starts halted and gdb attaches. <code>x/16wx 0</code> dumps the vector table.',
    { lang: 'sh', code: 'qemu-system-arm -M lm3s6965evb -kernel fw.elf -S -gdb tcp::1234' },
  ],
};
