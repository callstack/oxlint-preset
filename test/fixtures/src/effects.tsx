import { useEffect, useState } from 'react';
export function Profile({ first, last, ids }: { first: string; last: string; ids: Array<string> }) {
  const [full, setFull] = useState('');
  useEffect(() => {
    setFull(`${first} ${last}`);
  }, [first, last]);
  useEffect(() => {
    window.addEventListener('resize', () => {
      setFull('x');
    });
  }, []);
  function Inner() {
    return <p>{full}</p>;
  }
  return (
    <div>
      <Inner />
      {ids.map((id, index) => (
        <p key={index}>{id}</p>
      ))}
    </div>
  );
}
