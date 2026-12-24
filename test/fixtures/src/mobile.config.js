export const cached = localStorage.getItem('user');
export const id = sessionStorage.getItem('id');
export const data = Buffer.from('data');
export const directory = __dirname;
export const file = __filename;
export const mode = process.env.NODE_ENV;
export const load = () => fetch('/user');
