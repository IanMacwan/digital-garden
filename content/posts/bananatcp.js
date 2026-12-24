export const bananatcp = {
  slug: 'bananatcp',
  title: 'bananatcp: tcp/ip in userspace',
  date: '2026-11-23',
  stage: 'bud',
  tags: ['networking', 'c', 'linux'],
  summary: 'a tun device, raw ip packets, and a tcp handshake with a nc client.',
  body: [
    'a tun device sends raw ip packets, as a result it uses no ethernet and arp. i parse ipv4, check checksums, answer pings, and run a tcp state machine.',
    '<h2>one buffer, one cursor</h2>',
    'each layer pulls its header off the same buffer. if the packet is too short it gets null back.',
    {
      lang: 'c',
      code: `void *packet_pull(packet_t *p, size_t n) {
  if (p->offset + n > p->len) return NULL;
  void *hdr = p->buf + p->offset;
  p->offset += n;
  return hdr;
}`,
    },
    '<h2>what it skips</h2>',
    'no retransmits, no windows, one connection, a fixed isn. simple tcp, but i know which parts of the spec i left out.',
  ],
};
