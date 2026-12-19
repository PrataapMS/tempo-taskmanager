/** The only source of time; tests inject a fake. Domain functions take `now` as an argument. */
export interface Clock {
  now(): number;
}
