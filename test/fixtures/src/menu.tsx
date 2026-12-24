const save = async () => {
  await fetch('/save');
};

export const Menu = () => (
  <div>
    <div onClick={() => {}}>Open</div>
    <button onClick={save}>Save</button>
  </div>
);
