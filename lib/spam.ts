import { UserError } from "./orders.ts";

/** Refuses a form in which the hidden field (components/trap.tsx) was filled in. The message helps a real person whose browser filled it. */
export function refuseRobots(trap: unknown) {
  if (String(trap ?? "")) throw new UserError("This form looks filled in by a program. Please reload the page and type your details yourself.");
}
