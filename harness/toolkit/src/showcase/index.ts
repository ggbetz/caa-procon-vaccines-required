/** `caa showcase` (RFC 0015): the showcase bundle of the committed, tagged project state. */
import type { Command } from "../core/project.ts";
import { exportShowcase } from "./export.ts";

export const commands: Record<string, Command> = {
  "showcase export": {
    usage: "showcase export",
    help: "Write the showcase bundle of HEAD (clean work/, runs/, showcase.yaml; one showcase-<n> tag) to showcase/ and showcase.tar.gz",
    writes: true,
    run: exportShowcase,
  },
};
