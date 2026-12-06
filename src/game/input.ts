export const input = {
  left: false,
  right: false,
  up: false,
  down: false,
  flip: false,
};

export function clearInput() {
  input.left = false;
  input.right = false;
  input.up = false;
  input.down = false;
  input.flip = false;
}

export function pressDirection(dir: 'left' | 'right' | 'up' | 'down', pressed: boolean) {
  input[dir] = pressed;
}

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  (window as unknown as { __input?: typeof input }).__input = input;
}
