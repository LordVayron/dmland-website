/* Unpacks and resizes the big pictures away from the page, so scrolling never waits for them. */
onmessage = async ({ data: { id, url, w, h } }) => {
  try { const bmp = await createImageBitmap(await (await fetch(url)).blob(), { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }); postMessage({ id, bmp }, [bmp]); }
  catch { postMessage({ id }); }
};
