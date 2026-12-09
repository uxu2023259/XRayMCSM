import { init, type ECharts } from "echarts";
import { onMounted, onUnmounted, ref } from "vue";

export function useSimpleChart(dom: string) {
  let chart = ref<ECharts>();

  onMounted(() => {
    chart.value = init(document.getElementById(dom));
    chart.value.setOption(getSimpleChartDefaultOption());
  });

  onUnmounted(() => {
    chart.value?.dispose();
    chart.value = undefined;
  });

  return {
    instance: chart,
    setOption: (v: any) => chart.value?.setOption(v)
  };
}

export function useOverviewChart(dom: string) {
  let chart = ref<ECharts>();

  onMounted(() => {
    chart.value = init(document.getElementById(dom));
    chart.value.setOption(getChartDefaultOption());
  });

  onUnmounted(() => {
    chart.value?.dispose();
    chart.value = undefined;
  });

  return {
    instance: chart,
    setOption: (v: any) => chart.value?.setOption(v)
  };
}

function getChartDefaultOption() {
  return {
    tooltip: {
      trigger: "axis",
      backgroundColor: "#ffffff",
      borderColor: "#777777",
      borderWidth: 1,
      padding: [6, 10],
      textStyle: {
        color: "#111111",
        fontSize: 12
      },
      axisPointer: {
        type: "line",
        lineStyle: {
          color: "#777777",
          width: 1,
          type: "dashed"
        }
      },
      formatter: (params: any) => {
        const p = Array.isArray(params) ? params[0] : params;
        const data = p.data;
        const val =
          typeof data === "object" && data !== null && !Array.isArray(data)
            ? (data as Record<string, unknown>).value ??
              (data as Record<string, unknown>).runningInstance
            : Array.isArray(p.value)
              ? p.value[1]
              : p.value;
        const xVal =
          typeof data === "object" && data !== null && !Array.isArray(data)
            ? (data as Record<string, unknown>).time
            : p.axisValue;
        const num = Number(val);
        const displayVal = Number.isInteger(num) ? num : num.toFixed(1);
        return `<span style="color:#454545;font-size:11px">${xVal}</span><br/><span style="font-weight:600;font-size:13px;color:#111111">${displayVal}</span>`;
      }
    },
    grid: {
      show: false,
      borderWidth: 0,
      top: 8,
      bottom: 30,
      left: 34,
      right: 8
    },
    xAxis: {
      type: "category",
      show: true,
      axisLabel: {
        fontSize: 10,
        color: "#454545",
        margin: 4
      },
      axisLine: { show: true, lineStyle: { color: "#777777" } },
      axisTick: { show: false }
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 100,
      show: true,
      minInterval: 1,
      axisLabel: {
        formatter: "{value}",
        fontSize: 10,
        color: "#454545",
        margin: 4
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: "#d0d0d0",
          type: "solid",
          width: 1
        }
      },
      axisLine: { show: false },
      axisTick: { show: false }
    },
    series: [
      {
        type: "line",
        smooth: false,
        showSymbol: false,
        lineStyle: {
          color: "#000080",
          width: 2
        }
      }
    ]
  };
}

function getSimpleChartDefaultOption() {
  return {
    tooltip: {
      trigger: "axis",
      backgroundColor: "#ffffff",
      borderColor: "#777777",
      borderWidth: 1,
      padding: [6, 10],
      textStyle: {
        color: "#111111",
        fontSize: 12
      },
      axisPointer: {
        type: "line",
        lineStyle: {
          color: "#777777",
          width: 1,
          type: "dashed"
        }
      },
      formatter: (params: any) => {
        const p = Array.isArray(params) ? params[0] : params;
        const data = p.data;
        const val =
          typeof data === "object" && data !== null && !Array.isArray(data)
            ? data.value
            : Array.isArray(p.value)
              ? p.value[1]
              : p.value;
        const xVal =
          typeof data === "object" && data !== null && !Array.isArray(data)
            ? data.time
            : p.axisValue;
        return `<span style="color:#454545;font-size:11px">#${xVal}</span><br/><span style="font-weight:600;font-size:13px;color:#111111">${Number(val).toFixed(1)}<span style="font-size:11px;font-weight:400;margin-left:1px">%</span></span>`;
      }
    },
    grid: {
      show: false,
      borderWidth: 0,
      top: 6,
      bottom: 4,
      left: 34,
      right: 6
    },
    xAxis: { type: "category", show: false },
    yAxis: {
      type: "value",
      min: 0,
      max: 100,
      show: true,
      interval: 50,
      axisLabel: {
        formatter: "{value}%",
        fontSize: 10,
        color: "#454545",
        margin: 4
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: "#d0d0d0",
          type: "solid",
          width: 1
        }
      },
      axisLine: { show: false },
      axisTick: { show: false }
    },
    series: [
      {
        type: "line",
        smooth: false,
        showSymbol: false,
        lineStyle: {
          color: "#000080",
          width: 2
        }
      }
    ]
  };
}
