export { SlidesWorkspace, type SlidesWorkspaceProps } from "./components/SlidesWorkspace";
export { SLIDE_TEMPLATES, type SlideTemplate } from "./data/slideTemplates";
export {
  createEmptyDeck,
  openSlideFromDisk,
  parseSlideFileBytes,
  saveSlideToDisk,
  type SaveSlideResult,
} from "./utils/slideFiles";
