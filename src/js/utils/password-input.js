export function preventPasswordWhitespace(input, onRejected) {
  function removeWhitespace() {
    const value = input.value;
    if (!/\s/.test(value)) return;

    const selectionStart = input.selectionStart;
    const removedBeforeSelection =
      selectionStart === null ? 0 : (value.slice(0, selectionStart).match(/\s/g) ?? []).length;
    input.value = value.replace(/\s/g, "");
    if (selectionStart !== null) {
      const cursor = Math.max(0, selectionStart - removedBeforeSelection);
      input.setSelectionRange(cursor, cursor);
    }
    onRejected();
  }

  input.addEventListener("keydown", (event) => {
    if (event.key !== " " && event.code !== "Space") return;
    event.preventDefault();
    onRejected();
  });
  input.addEventListener("input", removeWhitespace);
}
