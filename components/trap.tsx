/** People never see this field. Programs that fill in every field do, and lib/spam.ts then refuses the form. */
export const Trap = () => (
  <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
    <label>Leave this empty<input type="text" name="leave_empty" tabIndex={-1} autoComplete="off" data-lpignore="true" data-1p-ignore="" /></label>
  </div>
);
