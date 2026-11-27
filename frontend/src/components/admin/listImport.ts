import { pl } from "../../i18n/pl";

const MAX_OPTIONS = 10000;
const MAX_OPTION_LENGTH = 256;

export async function parseListChooseFile(file: File): Promise<string[]> {
  if (!file.name.toLocaleLowerCase().endsWith(".txt")) {
    throw new Error(pl.admin.importListInvalidExtension);
  }

  let content: string;
  try {
    const bytes = await file.arrayBuffer();
    content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(pl.admin.importListUnreadable);
  }

  const options = content
    .replace(/^\uFEFF/, "")
    .split(/\r\n|\r|\n/)
    .map((option) => option.trim())
    .filter(Boolean);

  if (options.length === 0) {
    throw new Error(pl.admin.importListEmpty);
  }
  if (options.length > MAX_OPTIONS) {
    throw new Error(pl.admin.importListTooMany);
  }
  if (options.some((option) => option.length > MAX_OPTION_LENGTH)) {
    throw new Error(pl.admin.importListOptionTooLong);
  }
  if (new Set(options.map((option) => option.toLocaleLowerCase())).size !== options.length) {
    throw new Error(pl.admin.importListDuplicate);
  }

  return options;
}
