import { defineUnlistedScript } from "wxt/utils/define-unlisted-script";

export default defineUnlistedScript(async () => {
  // WXT runs this file once at build time to read its settings, where styles cannot load. The import still ships in the same file.
  const { startOnPage } = await import("../page/start");
  startOnPage();
});
