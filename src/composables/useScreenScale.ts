import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/**
 * 大屏等比缩放：监听「容器」的实际尺寸而非窗口。
 * 缩放比例只由宽度决定，画布高度 = 容器高度 / 缩放比例，因此纵向始终铺满容器，
 * 不会出现 1920×1080 固定画布在更高窗口里上下留黑边的情况。
 * 超宽屏时按最小设计高度限制缩放，避免固定高度的面板被裁掉。
 */
export function useScreenScale(
  containerRef: Ref<HTMLElement | null>,
  designWidth = 1920,
  designHeight = 1080,
  minDesignHeight = Math.round(designHeight * 0.9),
) {
  const scale = ref(1)
  const offsetX = ref(0)
  const canvasHeight = ref(designHeight)

  const update = () => {
    const el = containerRef.value
    if (!el) return
    const width = el.clientWidth
    const height = el.clientHeight
    if (!width || !height) return
    const nextScale = Math.min(width / designWidth, height / minDesignHeight)
    scale.value = nextScale
    // 高度自适应：画布撑满容器高度，多出来的空间由 flex 面板 / 3D 舞台吸收
    canvasHeight.value = height / nextScale
    // 纵向始终铺满（无偏移）；横向仅在超宽屏时居中
    offsetX.value = (width - designWidth * nextScale) / 2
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

  return { scale, offsetX, canvasHeight }
}
