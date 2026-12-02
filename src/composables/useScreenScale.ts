import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/**
 * 大屏等比缩放：监听「容器」的实际尺寸而非窗口，按设计稿短边等比缩放并居中。
 * 这样无论大屏是内嵌在布局 Content 中，还是进入浏览器全屏，都能正确铺满且不变形。
 */
export function useScreenScale(
  containerRef: Ref<HTMLElement | null>,
  designWidth = 1920,
  designHeight = 1080,
) {
  const scale = ref(1)
  const offsetX = ref(0)
  const offsetY = ref(0)

  const update = () => {
    const el = containerRef.value
    if (!el) return
    const width = el.clientWidth
    const height = el.clientHeight
    if (!width || !height) return
    const nextScale = Math.min(width / designWidth, height / designHeight)
    scale.value = nextScale
    offsetX.value = (width - designWidth * nextScale) / 2
    offsetY.value = (height - designHeight * nextScale) / 2
  }

  let resizeObserver: ResizeObserver | undefined

  onMounted(() => {
    update()
    if (containerRef.value) {
      resizeObserver = new ResizeObserver(update)
      resizeObserver.observe(containerRef.value)
    }
    window.addEventListener('resize', update, { passive: true })
    window.addEventListener('orientationchange', update, { passive: true })
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', update)
    window.removeEventListener('orientationchange', update)
    resizeObserver?.disconnect()
  })

  return { scale, offsetX, offsetY }
}
