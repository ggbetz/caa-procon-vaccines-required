/**
 * Filters response.arguments to a single argument by label.
 *
 * Intended use: insert before validation plugins in an Argdown pipeline
 * to focus checks on a specific argument. If request.argument is undefined
 * or absent, this plugin is a no-op (all arguments are retained).
 *
 * Plugin position: should run AFTER 'build-model' but BEFORE validation plugins.
 *
 * Data model: filters on response.arguments keys (argument names/titles).
 *
 * Output: response.arguments is mutated in-place to contain only the target.
 */

import {
  IArgdownPlugin,
  IArgdownRequest,
  IArgdownResponse,
  IArgdownLogger,
} from "@argdown/core";

export class FilterByArgumentLabelPlugin implements IArgdownPlugin {
  name = "FilterByArgumentLabelPlugin";

  run(
    request: IArgdownRequest,
    response: IArgdownResponse,
    logger: IArgdownLogger,
  ): void {
    const target = (request as any).argument as string | undefined;

    if (!target) return; // no filter: pass through unchanged

    const argumentsMap = (response as any).arguments as
      | Record<string, unknown>
      | undefined;
    if (!argumentsMap) return;

    // If target doesn't exist, leave the map unchanged (don't error)
    if (!(target in argumentsMap)) return;

    // Keep only the target argument
    const filtered: Record<string, unknown> = {};
    filtered[target] = argumentsMap[target];
    (response as any).arguments = filtered;
  }
}
