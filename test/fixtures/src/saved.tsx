const save = () => fetch('/save');
const report = (error: unknown) => {
  throw new Error('Save failed', { cause: error });
};

export const Save = () => (
  <button
    onClick={() => {
      save().catch(report);
    }}
    type="button"
  >
    Save
  </button>
);
