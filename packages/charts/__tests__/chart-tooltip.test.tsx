import { ChakraProvider, defaultSystem } from "@chakra-ui/react"
import { render } from "@testing-library/react"
import { Line, LineChart, Tooltip, XAxis } from "recharts"
import { Chart, useChart } from "../src"

const data = [
  { hour: 0, sales: 0 },
  { hour: 1, sales: 5 },
]

const Demo = ({ activeIndex }: { activeIndex: number }) => {
  const chart = useChart({ data, series: [{ name: "sales", label: "Sales" }] })
  return (
    <Chart.Root chart={chart}>
      <LineChart width={400} height={200} data={chart.data}>
        <XAxis dataKey="hour" />
        <Tooltip
          defaultIndex={activeIndex}
          content={<Chart.Tooltip formatter={(value) => `$${value}`} />}
        />
        <Line dataKey={chart.key("sales")} isAnimationActive={false} />
      </LineChart>
    </Chart.Root>
  )
}

const getTooltip = (element: React.ReactElement) => {
  const { container } = render(
    <ChakraProvider value={defaultSystem}>{element}</ChakraProvider>,
  )
  const tooltip = container.querySelector(".recharts-tooltip-wrapper")!
  const [label, name, value] = Array.from(
    tooltip.querySelectorAll("p, span"),
    (node) => node.textContent,
  )
  return { label, name, value }
}

describe("Chart.Tooltip", () => {
  test("formats a value of 0", () => {
    const { name, value } = getTooltip(<Demo activeIndex={0} />)
    expect(name).toBe("Sales")
    expect(value).toBe("$0")
  })

  test("shows a label of 0", () => {
    expect(getTooltip(<Demo activeIndex={0} />).label).toBe("0")
  })

  test("shows a label and value above 0", () => {
    expect(getTooltip(<Demo activeIndex={1} />)).toEqual({
      label: "1",
      name: "Sales",
      value: "$5",
    })
  })
})
