/** Adds two numbers. */
export const sum = (a: number, b: number) => a + helper(b);

/** Returns the value. */
const helper = (value: number) => {
  // Return the value to the caller.
  return value;
};

// Ref: https://github.com/o/r/issues/12
export const LIMIT = 2;

// External fact: Safari drops the first frame after resume.
export const FIRST_FRAME = 2;

// See https://github.com/o/r/issues/12
export const MAXIMUM = 3;
