// Soft-edged canvas drawing without a blur per shape.
//
// Setting ctx.filter = "blur(...)" and then drawing thousands of shapes makes Chrome run one blur
// pass per shape on its GPU process. The script returns in milliseconds, but the GPU process is
// jammed for seconds, and since it also draws Chrome's own tabs, the whole browser freezes.
// Instead, draw the shapes sharp on a layer of their own, then blur the layer once onto the canvas.

/**
 * A transparent layer the size of ctx's canvas, with the same transform, to draw shapes on.
 * `flush(blur)` blurs it once onto ctx (blur in the same units as ctx.filter would use) and
 * clears it, so it can be reused for the next set of shapes.
 */
export function blurLayer(ctx) {
  const { canvas } = ctx;
  const layer = document.createElement("canvas");
  layer.width = canvas.width;
  layer.height = canvas.height;
  const l = layer.getContext("2d");
  const transform = ctx.getTransform();
  l.setTransform(transform);
  return {
    ctx: l,
    flush(blur) {
      ctx.save();
      // Drawn back under ctx's own transform, so the blur radius means what it did per shape.
      ctx.setTransform(transform);
      ctx.filter = `blur(${blur}px)`;
      ctx.drawImage(layer, 0, 0, layer.width / transform.a, layer.height / transform.d);
      ctx.restore();
      l.save();
      l.setTransform(1, 0, 0, 1, 0, 0);
      l.clearRect(0, 0, layer.width, layer.height);
      l.restore();
    },
  };
}
