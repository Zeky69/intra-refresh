// Nouvelle carte « To-do » : une liste de tâches à cocher.
(() => {
  const I42 = globalThis.I42;
  const { h, ring, head, action } = I42.kit;
  const { tasksOf, checkTask, taskList, taskForm } = I42.kept;
  const doneIn = (d) => d.filter((t) => t.done).length;

  const list = (d, o, id) => [
    head(o.label || "To-do", d.length ? `${doneIn(d)} of ${d.length}` : ""),
    taskList(id, d),
    taskForm(id),
  ];
  const progress = (d, o, id) => [
    h("div", "v-duo", [
      ring(d.length ? (doneIn(d) / d.length) * 100 : 0, `${doneIn(d)}/${d.length}`, "done", "small"),
      taskList(id, d),
    ]),
    taskForm(id),
  ];
  function next(d, o, id) {
    const task = d.find((t) => !t.done);
    return [
      h("div", "v-focus", [
        h("span", "", d.length ? `${d.length - doneIn(d)} left` : "Nothing to do"),
        h("strong", "v-big", task?.text ?? "All done"),
        ...(task && !I42.kept.guest() ? [action("v-button", "Mark as done", () => checkTask(id, task.at, true))] : []),
      ]),
      taskForm(id),
    ];
  }

  const SAMPLE = [["Finish the parser", true], ["Book an evaluation", false], ["Read the subject", false]];
  I42.WIDGETS.todo = {
    name: "To-do", hint: "Your tasks, checked off one by one", min: [5, 12], size: [7, 26],
    sample: () => SAMPLE.map(([line, done], i) => ({ text: line, done, at: i })),
    read: (o, id) => tasksOf(id),
    fields: [{ key: "label", label: "Name", type: "text", placeholder: "To-do" }],
    styles: {
      list: { name: "List", draw: list },
      progress: { name: "Progress", draw: progress },
      next: { name: "One at a time", draw: next },
    },
  };
})();
