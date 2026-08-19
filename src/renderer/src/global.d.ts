import { electronApi } from '../../preload';

declare global {
  interface Window {
    api: typeof electronApi;
  }
}
