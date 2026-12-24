import React, { useEffect, useEffect as run } from 'react';

export function Effects({ log }: { log: () => void }) {
  useEffect(log);
  run(log);
  React.useEffect(log);
  useEffect(log, [log]);
  return null;
}
