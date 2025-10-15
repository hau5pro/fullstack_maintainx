export class DateUtils {
  static timestamp() {
    const now = new Date();
    const year = `${now.getUTCFullYear()}`;
    const month = `${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const date = `${String(now.getUTCDate()).padStart(2, "0")}`;
    const hours = `${String(now.getUTCHours()).padStart(2, "0")}`;
    const minutes = `${String(now.getUTCMinutes()).padStart(2, "0")}`;
    const seconds = `${String(now.getUTCSeconds()).padStart(2, "0")}`;
    const ts = `${year}-${month}-${date} - ${hours}:${minutes}:${seconds}`;
    return ts;
  }
}
