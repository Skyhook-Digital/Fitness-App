import { Redirect } from 'expo-router';

/** Any unknown address (for example the web preview's own page path) opens the logbook. */
export default function NotFound() {
  return <Redirect href="/" />;
}
