import { t } from "../i18n";
export const element = <T extends HTMLElement = HTMLElement>(root: ParentNode, id: string): T => {
  const node = root.querySelector<T>(`#${id}`);
  if (!node) throw new Error(`${t("missingElement")} ${id}`);
  return node;
};
export const setText = (root: ParentNode, id: string, text: string) => {
  element(root, id).textContent = text;
};
