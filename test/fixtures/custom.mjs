import preset from '../../src/react-native.ts';

export default {
  extends: [preset],
  env: preset.env,
  rules: { 'react-doctor/effect-needs-cleanup': 'off' },
};
