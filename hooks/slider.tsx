import type { ClientModule } from 'claude-code'

/** What the panel hands the slider: the value in use and the range it may take. */
export type SliderProps = { value: number; least: number; most: number; step: number }

/** A value picked while the pointer is down, shown at once and sent when it comes up. */
type Held = { picking?: number }

/** What the slider tells the hooks module: the value picked, not yet checked. */
export type SliderPost = { value: number }

const snap = (value: number, { least, most, step }: SliderProps): number =>
  Math.min(most, Math.max(least, Math.round((value - least) / step) * step + least))

/**
 * A drag slider: press anywhere on the track and drag, or click it and use
 * the arrow keys. The track follows the pointer at once; the value is posted
 * when the button comes up, so the setting is saved once a drag, not every frame.
 */
const Slider: ClientModule<SliderProps, Held> = (props, surface) => {
  const { Box, Text } = surface.elements
  const shown = surface.state?.picking ?? props.value
  const at = (x: number) => snap(props.least + (x / surface.columns) * (props.most - props.least), props)

  surface.onPointer(event => {
    // Before its first layout the slider has no width to measure a press against.
    if (surface.columns <= 0) {
      return
    }
    const x = event.fine?.x ?? event.x + 0.5

    if (event.type === 'down' || (event.type === 'move' && surface.state?.picking !== undefined)) {
      surface.setState({ picking: at(x) })
    } else if (event.type === 'up' && surface.state?.picking !== undefined) {
      surface.post({ value: at(x) } satisfies SliderPost)
      surface.setState({})
    }
  })
  surface.onKey(event => {
    const by = event.key === 'right' || event.key === 'up' ? props.step : event.key === 'left' || event.key === 'down' ? -props.step : 0

    if (by !== 0) {
      surface.post({ value: snap(props.value + by, props) } satisfies SliderPost)
    }
  })
  const share = Math.round(((shown - props.least) / (props.most - props.least)) * 100)

  return (
    <Box flexDirection="row" alignItems="center" width="100%">
      <Box width={`${share}%`} height={0.35} backgroundColor="suggestion" />
      <Text color="suggestion">●</Text>
      <Box flexGrow={1} height={0.35} backgroundColor="userMessageBackground" />
    </Box>
  )
}

export default Slider
