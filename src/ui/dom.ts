export const element = <T extends HTMLElement = HTMLElement>(root: ParentNode, id: string): T => {
  const node = root.querySelector<T>(`#${id}`);
  if (!node) throw new Error(`Не найден элемент интерфейса: ${id}`);
  return node;
};
export const setText = (root: ParentNode, id: string, text: string) => {
  element(root, id).textContent = text;
};
export const html = (markup: string): HTMLElement => {
  const template = document.createElement("template");
  template.innerHTML = markup.trim();
  return template.content.firstElementChild as HTMLElement;
};
