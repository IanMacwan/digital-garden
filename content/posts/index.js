// Register posts here. To add one: copy a post file, edit it, import it below.
// Fields: slug (lowercase-with-dashes), title, date (YYYY-MM-DD), stage (seed | bud | tree),
// tags, summary, body. See js/pages/post.js for the body block formats.
import { uartShell } from './uart-shell.js';
import { bananatcp } from './bananatcp.js';
import { cortexM3 } from './cortex-m3.js';

export const posts = [uartShell, bananatcp, cortexM3];
