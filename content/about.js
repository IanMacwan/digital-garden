// About page content.
export const about = {
  bio: ['third-year cs student at toronto metropolitan university. c, c++, linux, rtos, firmware, and embedded systems.'],

  // Optional photos, shown under the bio. Example:
  //   { src: 'assets/images/me.jpg', alt: 'what it shows', caption: 'optional' }
  photos: [],

  projects: [
    { name: 'bananatcp', url: 'https://github.com/IanMacwan/bananatcp', desc: 'userspace tcp/ip stack in c over tun.' },
    { name: 'freertos-uart-command-shell', url: 'https://github.com/IanMacwan/freertos-uart-command-shell', desc: 'uart shell on an stm32 with freertos.' },
    { name: 'embedded-fw', url: 'https://github.com/IanMacwan/embedded-fw', desc: 'bare-metal cortex-m3 firmware, no hal.' },
  ],
  history: [
    ['2026', 'swe intern, performance & hft infra, luca theory'],
    ['2025', 'ai qa intern, main brain ai'],
  ],
};
