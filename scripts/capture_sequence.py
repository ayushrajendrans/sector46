import asyncio, sys, time
from playwright.async_api import async_playwright
N=int(sys.argv[1]) if len(sys.argv)>1 else 90
CSS="""header,[data-content],[data-scroll-cue],[data-shade],[data-stripes],.s46-preloader,[data-sweep],[data-midline],[data-end]{display:none!important}
section[aria-label^='Sector 46'] > div > div.pointer-events-none, section[aria-label^='Sector 46'] div.pointer-events-none{display:none!important}
section[aria-label^='Sector 46'] .relative.z-10{display:none!important}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--no-proxy-server","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        ctx=await b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True)
        pg=await ctx.new_page()
        await pg.add_init_script("sessionStorage.setItem('s46-preloaded','1'); sessionStorage.setItem('s46-intro','1'); window.__forceGPU=1; window.__heroCapture=true;")
        await pg.goto("http://localhost:3046/",wait_until="load")
        await pg.add_style_tag(content=CSS)
        await pg.wait_for_timeout(9000)
        t=time.time()
        for i in range(N):
            await pg.evaluate(f"window.__heroProgress.value={i/(N-1)}")
            await pg.wait_for_timeout(450)
            await pg.screenshot(path=f"/tmp/seq/f{i:04d}.png")
        print("captured",N,"in",round(time.time()-t),"s")
        await b.close()
asyncio.run(main())
