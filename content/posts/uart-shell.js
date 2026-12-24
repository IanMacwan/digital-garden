export const uartShell = {
  slug: 'uart-shell',
  title: 'a uart shell on freertos',
  date: '2026-11-24',
  stage: 'bud',
  tags: ['embedded', 'freertos', 'stm32'],
  summary: 'isr to queue to task, and the race i found in my first design.',
  body: [
    'type <code>led on</code> or <code>status</code> in a serial terminal and the firmware runs it. one task owns each job.',
    { lang: 'sh', code: 'isr -> byte queue -> rx task -> command queue -> command task -> led task' },
    '<h2>the bug</h2>',
    'my first isr wrote bytes straight into a shared line buffer. two bytes before the task ran, and one got overwritten. now the isr only enqueues, and the rx task is the only code that touches the buffer.',
    {
      lang: 'c',
      code: `BaseType_t woken = pdFALSE;
xQueueSendFromISR(byte_queue, &byte, &woken);
portYIELD_FROM_ISR(woken);`,
    },
    '<h2>next</h2>',
    'dma with idle-line detection, and a command table instead of if/else.',
  ],
};
