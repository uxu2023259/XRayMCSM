<script setup lang="ts">
import { getFileExtName } from "@/tools/fileManager";
import { getRandomId } from "@/tools/randId";
import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { javascript } from "@codemirror/lang-javascript";
import { json, jsonParseLinter } from "@codemirror/lang-json";
import { python } from "@codemirror/lang-python";
import { xml } from "@codemirror/lang-xml";
import { LanguageSupport, StreamLanguage } from "@codemirror/language";
import * as propertiesMode from "@codemirror/legacy-modes/mode/properties";
import * as shellMode from "@codemirror/legacy-modes/mode/shell";
import * as yamlMode from "@codemirror/legacy-modes/mode/yaml";
import { linter, lintGutter } from "@codemirror/lint";
import { EditorState, StateEffect } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { basicSetup } from "codemirror";
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useScreen } from "../hooks/useScreen";

const emit = defineEmits(["update:text"]);
const uuid = getRandomId();
const DOM_ID = `file-editor-${uuid}`;
const { isPhone } = useScreen();

const props = defineProps<{
  text: string;
  height: string;
  filename: string;
}>();

const editorContainer = ref<HTMLElement>();
let startDistance = 0;
let startScale = 1;
const MAX_SCALE = 1.25;
const MIN_SCALE = 0.4;
const baseFontSize = isPhone.value ? 12 : 15;
const baseLineHeight = isPhone.value ? 16 : 22;
const currentFontSize = ref(baseFontSize);
const currentLineHeight = ref(baseLineHeight);
let scale = 1;
let animationFrameId = 0;

const jsonLintExtensions = [lintGutter(), linter(jsonParseLinter())];

const getLanguageExtension = () => {
  const ext = getFileExtName(props.filename);
  const isJSON = ["json", "json5"].includes(ext);

  const languagesMap = [
    { name: ["json", "json5"], plugin: () => [json(), ...(isJSON ? jsonLintExtensions : [])] },
    {
      name: ["js", "jsx", "ts", "tsx", "mjs", "djs"],
      plugin: () => [javascript({ jsx: true, typescript: ext === "ts" })]
    },
    { name: ["xml"], plugin: () => [xml()] },
    { name: ["css", "less", "scss"], plugin: () => [css()] },
    { name: ["html", "vue"], plugin: () => [html()] },
    {
      name: ["yaml", "yml", "toml"],
      plugin: () => [new LanguageSupport(StreamLanguage.define(yamlMode.yaml))]
    },
    {
      name: ["properties", "ini"],
      plugin: () => [new LanguageSupport(StreamLanguage.define(propertiesMode.properties))]
    },
    {
      name: ["shell", "sh", "bat", "cmd"],
      plugin: () => [new LanguageSupport(StreamLanguage.define(shellMode.shell))]
    },
    { name: ["py", "pyi", "pyw"], plugin: () => [python()] }
  ];

  return languagesMap.find((item) => item.name.includes(ext))?.plugin() ?? [javascript()];
};

let editor: EditorView | null = null;

const createThemeExtension = () => {
  return EditorView.theme({
    "&": {
      color: "#202326",
      backgroundColor: "#ffffff",
      fontFamily: '"Courier New", Courier, monospace',
      fontSize: `${currentFontSize.value}px`,
      lineHeight: `${currentLineHeight.value}px`,
      "--cm-lint-marker-error-color": "#9a2c25"
    },
    ".cm-content": {
      caretColor: "#003b70",
      color: "#202326",
      fontSize: `${currentFontSize.value}px`,
      lineHeight: `${currentLineHeight.value}px`,
      padding: "6px 0"
    },
    ".cm-gutters": {
      backgroundColor: "#e4e7e9",
      color: "#4d5458",
      borderRight: "1px solid #9aa1a4",
      fontSize: `${currentFontSize.value}px`,
      minWidth: `${currentFontSize.value * 3}px`
    },
    ".cm-activeLine": { backgroundColor: "#f0f3f5" },
    ".cm-activeLineGutter": { color: "#003b70", backgroundColor: "#d8e2ea" },
    ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#003b70" },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": {
      backgroundColor: "#b8cfe4"
    },
    ".cm-tooltip": { border: "1px solid #777d80", backgroundColor: "#fff", color: "#202326" },
    ".cm-tooltip-autocomplete ul li[aria-selected]": {
      color: "#fff",
      backgroundColor: "#003399"
    }
  }, { dark: false });
};

const baseExtensions = [
  basicSetup,
  EditorView.lineWrapping,
  EditorView.updateListener.of((update) => {
    if (!update.changes.empty) emit("update:text", update.state.doc.toString());
  })
];

const updateEditor = () => {
  if (!editor) return;
  editor.dispatch({
    effects: StateEffect.reconfigure.of([
      ...baseExtensions,
      ...getLanguageExtension(),
      createThemeExtension()
    ])
  });
};

const initEditor = () => {
  const startState = EditorState.create({
    doc: props.text,
    extensions: [...baseExtensions, ...getLanguageExtension(), createThemeExtension()]
  });

  const parentElement = document.getElementById(DOM_ID);
  if (!parentElement) return;
  editor = new EditorView({ state: startState, parent: parentElement });
};

const handleTouchMove = (e: TouchEvent) => {
  if (e.touches.length === 2 && editorContainer.value) {
    e.preventDefault();
    cancelAnimationFrame(animationFrameId);
    animationFrameId = requestAnimationFrame(() => {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const currentDistance = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

      if (startDistance > 0) {
        const scaleFactor = currentDistance / startDistance;
        const newScale = startScale * scaleFactor;
        scale = Math.min(Math.max(newScale, MIN_SCALE), MAX_SCALE);

        currentFontSize.value = Math.round(baseFontSize * scale);
        currentLineHeight.value = Math.round(baseLineHeight * scale);

        updateEditor();
      }
    });
  }
};

const handleTouchStart = (e: TouchEvent) => {
  if (e.touches.length === 2) {
    const t1 = e.touches[0];
    const t2 = e.touches[1];
    startDistance = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    startScale = scale;
  }
};

const handleTouchEnd = () => {
  startDistance = 0;
  cancelAnimationFrame(animationFrameId);
};

onMounted(() => {
  initEditor();
  const container = editorContainer.value;
  if (container) {
    container.addEventListener("touchstart", handleTouchStart);
    container.addEventListener("touchmove", handleTouchMove, { passive: false });
    container.addEventListener("touchend", handleTouchEnd);
    container.addEventListener("touchcancel", handleTouchEnd);
  }
});

onBeforeUnmount(() => {
  const container = editorContainer.value;
  if (container) {
    container.removeEventListener("touchstart", handleTouchStart);
    container.removeEventListener("touchmove", handleTouchMove);
    container.removeEventListener("touchend", handleTouchEnd);
    container.removeEventListener("touchcancel", handleTouchEnd);
  }
  if (editor) {
    editor.destroy();
    editor = null;
  }
  cancelAnimationFrame(animationFrameId);
});
</script>

<template>
  <div class="editor-wrapper">
    <div ref="editorContainer" class="editor-container">
      <div :id="DOM_ID" class="file-editor"></div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.editor-wrapper {
  height: v-bind("props.height");
  overflow: auto;
  border: 1px solid #777d80;
  background: #fff;
  touch-action: pan-y;
}

.editor-container {
  min-height: 100%;
  transform-origin: 0 0;
}

.file-editor {
  :deep(.cm-editor) {
    min-height: v-bind("props.height");
    color: #202326;
    background: #fff;
    font-family: "Courier New", Courier, monospace;
  }

  :deep(.cm-lint-marker-error) {
    background-image: none !important;
    width: calc(1em * 1.2);
    height: 1em;
    margin-left: 0.2em;
    color: #9a2c25;
    font: bold 12px/1 "Courier New", Courier, monospace;
  }

  :deep(.cm-lint-marker-error::after) {
    content: "!";
    display: block;
  }

  :deep(.cm-lintRange-error) {
    background-image: none !important;
    border-bottom: 1px dotted #9a2c25;
  }
}
</style>
