// @vitest-environment jsdom
import { Timestamp } from "firebase/firestore";
import { createSignal } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, expect, it, vi } from "vitest";
import { decodeTaskDate } from "../src/taskDate";
import TaskEditor from "../src/TaskEditor";
import type { Task } from "../src/task";
import { completeTask, deleteTask, reopenTask, setTaskDate, setTaskDetails, setTaskTitle } from "../src/userData";

vi.mock("../src/userData", () => ({
  deleteTask: vi.fn().mockResolvedValue(undefined),
  completeTask: vi.fn().mockResolvedValue(undefined),
  reopenTask: vi.fn().mockResolvedValue(undefined),
  setTaskDetails: vi.fn().mockResolvedValue(undefined),
  setTaskDate: vi.fn().mockResolvedValue(undefined),
  setTaskTitle: vi.fn().mockResolvedValue(undefined),
}));

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it.each(["Back", "Reopen", "Escape"])("keeps completed tasks read-only when using %s", (action) => {
  const onBack = vi.fn();
  dispose = render(() => (
    <TaskEditor
      taskId="first"
      userData={{ tasks: { first: { title: "Buy bread", details: "", date: decodeTaskDate("2026-10-04"), completedAt: Timestamp.now() } }, repeatingTasks: {} }}
      session={{ status: "SignedIn", user: { userId: "alice", photoUrl: null } }}
      showNotice={vi.fn()}
      onBack={onBack}
    />
  ), document.body);

  const input = document.querySelector("input")!;
  expect(input.readOnly).toBe(true);
  input.value = "Changed title";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  const date = document.querySelector<HTMLInputElement>('input[name="date"]')!;
  expect(date.readOnly).toBe(true);
  date.value = "2026-10-05";
  date.dispatchEvent(new Event("input", { bubbles: true }));
  const details = document.querySelector("textarea")!;
  expect(details.readOnly).toBe(true);
  details.value = "Changed details";
  details.dispatchEvent(new Event("input", { bubbles: true }));
  const buttons = [...document.querySelectorAll("button")];
  const buttonName = (button: HTMLButtonElement) => button.getAttribute("aria-label") ?? button.textContent;
  expect(buttons.map(buttonName)).toEqual(["Back", "Reopen", "Delete"]);
  if (action === "Escape") {
    details.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  } else {
    buttons.find((button) => buttonName(button) === action)!.click();
  }

  expect(setTaskDetails).not.toHaveBeenCalled();
  expect(setTaskTitle).not.toHaveBeenCalled();
  expect(setTaskDate).not.toHaveBeenCalled();
  expect(completeTask).not.toHaveBeenCalled();
  expect(onBack).toHaveBeenCalledOnce();
  if (action === "Reopen") {
    expect(reopenTask).toHaveBeenCalledExactlyOnceWith("alice", "first");
  } else {
    expect(reopenTask).not.toHaveBeenCalled();
  }
});

it.each([
  ["title", "Buy bread "],
  ["details", "New details"],
  ["date", ""],
])("prompts on Escape after changing %s and skips the prompt after reverting", (name, changedValue) => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const onBack = vi.fn();
  const showNotice = vi.fn();
  dispose = render(() => <TaskEditor
    taskId="first"
    userData={{ tasks: { first: { title: "Buy bread", details: "", completedAt: null, date: decodeTaskDate("2026-10-04") } }, repeatingTasks: {} }}
    session={{ status: "SignedIn", user: { userId: "alice", photoUrl: null } }}
    showNotice={showNotice}
    onBack={onBack}
  />, document.body);
  const field = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`)!;
  const initialValue = field.value;
  field.value = changedValue!;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  field.dispatchEvent(escape);
  expect(escape.defaultPrevented).toBe(true);
  expect(confirm).toHaveBeenCalledExactlyOnceWith("Discard changes?");
  expect(onBack).not.toHaveBeenCalled();
  expect(field.value).toBe(changedValue);

  field.value = initialValue;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  const revertedEscape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  field.dispatchEvent(revertedEscape);
  expect(revertedEscape.defaultPrevented).toBe(true);
  expect(onBack).toHaveBeenCalledOnce();
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(setTaskTitle).not.toHaveBeenCalled();
  expect(setTaskDetails).not.toHaveBeenCalled();
  expect(setTaskDate).not.toHaveBeenCalled();
  expect(showNotice).not.toHaveBeenCalled();
});

it.each(["Save", "Complete", "Cmd+Enter", "Ctrl+Enter"])("saves edits to incomplete tasks with %s", (action) => {
  dispose = render(() => (
    <TaskEditor
      taskId="first"
      userData={{ tasks: { first: { title: "Buy bread", details: "", completedAt: null, date: decodeTaskDate("2026-10-04") } }, repeatingTasks: {} }}
      session={{ status: "SignedIn", user: { userId: "alice", photoUrl: null } }}
      showNotice={vi.fn()}
      onBack={vi.fn()}
    />
  ), document.body);

  const input = document.querySelector("input")!;
  expect(input.readOnly).toBe(false);
  const date = document.querySelector<HTMLInputElement>('input[name="date"]')!;
  date.value = "2026-10-05";
  date.dispatchEvent(new Event("input", { bubbles: true }));
  const details = document.querySelector("textarea")!;
  details.value = "Whole grain\nTwo loaves";
  details.dispatchEvent(new Event("input", { bubbles: true }));
  input.value = "Buy eggs";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  if (action === "Cmd+Enter" || action === "Ctrl+Enter") {
    details.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(setTaskDetails).not.toHaveBeenCalled();
    const shortcut = new KeyboardEvent("keydown", { key: "Enter", metaKey: action === "Cmd+Enter", ctrlKey: action === "Ctrl+Enter", bubbles: true, cancelable: true });
    details.dispatchEvent(shortcut);
    expect(shortcut.defaultPrevented).toBe(true);
  } else {
    [...document.querySelectorAll("button")].find((button) => (button.getAttribute("aria-label") ?? button.textContent) === action)!.click();
  }

  expect(setTaskDetails).toHaveBeenCalledExactlyOnceWith("alice", "first", "Whole grain\nTwo loaves");
  expect(setTaskDate).toHaveBeenCalledExactlyOnceWith("alice", "first", "2026-10-05");
  expect(setTaskTitle).toHaveBeenCalledExactlyOnceWith("alice", "first", "Buy eggs");
  if (action === "Complete") {
    expect(completeTask).toHaveBeenCalledExactlyOnceWith("alice", "first");
  } else {
    expect(completeTask).not.toHaveBeenCalled();
  }
});

it("does not save a draft if the task is completed on another device", () => {
  const [task, setTask] = createSignal<Task>({ title: "Buy bread", details: "", completedAt: null, date: decodeTaskDate("2026-10-04") });
  const onBack = vi.fn();
  dispose = render(() => (
    <TaskEditor
      taskId="first"
      userData={{ tasks: { first: task() }, repeatingTasks: {} }}
      session={{ status: "SignedIn", user: { userId: "alice", photoUrl: null } }}
      showNotice={vi.fn()}
      onBack={onBack}
    />
  ), document.body);

  const input = document.querySelector("input")!;
  const date = document.querySelector<HTMLInputElement>('input[name="date"]')!;
  date.value = "2026-10-05";
  date.dispatchEvent(new Event("input", { bubbles: true }));
  const details = document.querySelector("textarea")!;
  details.value = "Whole grain\nTwo loaves";
  details.dispatchEvent(new Event("input", { bubbles: true }));
  input.value = "Buy eggs";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  setTask({ title: "Buy bread", details: "", date: decodeTaskDate("2026-10-04"), completedAt: Timestamp.now() });
  expect(input.readOnly).toBe(true);
  expect(date.readOnly).toBe(true);
  expect(details.readOnly).toBe(true);
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", metaKey: true }));

  expect(setTaskDetails).not.toHaveBeenCalled();
  expect(setTaskTitle).not.toHaveBeenCalled();
  expect(setTaskDate).not.toHaveBeenCalled();
  expect(onBack).toHaveBeenCalledOnce();
});

it("prevents saving a cleared task date", () => {
  const showNotice = vi.fn();
  const onBack = vi.fn();
  dispose = render(() => (
    <TaskEditor
      taskId="first"
      userData={{ tasks: { first: { title: "Buy bread", details: "", completedAt: null, date: decodeTaskDate("2026-10-04") } }, repeatingTasks: {} }}
      session={{ status: "SignedIn", user: { userId: "alice", photoUrl: null } }}
      showNotice={showNotice}
      onBack={onBack}
    />
  ), document.body);

  const date = document.querySelector<HTMLInputElement>('input[name="date"]')!;
  date.value = "";
  date.dispatchEvent(new Event("input", { bubbles: true }));
  document.querySelector<HTMLButtonElement>('[aria-label="Save"]')!.click();

  expect(setTaskDate).not.toHaveBeenCalled();
  expect(onBack).not.toHaveBeenCalled();
  expect(showNotice).toHaveBeenCalledExactlyOnceWith("A date is required.");
});

it.each(["Save", "Complete"])("rejects dates beyond one year when clicking %s", (action) => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 9, 4, 12));
  const showNotice = vi.fn();
  const onBack = vi.fn();
  dispose = render(() => (
    <TaskEditor
      taskId="first"
      userData={{ tasks: { first: { title: "Buy bread", details: "", completedAt: null, date: decodeTaskDate("2026-10-04") } }, repeatingTasks: {} }}
      session={{ status: "SignedIn", user: { userId: "alice", photoUrl: null } }}
      showNotice={showNotice}
      onBack={onBack}
    />
  ), document.body);

  const date = document.querySelector<HTMLInputElement>('input[name="date"]')!;
  date.value = "2027-10-05";
  date.dispatchEvent(new Event("input", { bubbles: true }));
  [...document.querySelectorAll("button")].find((button) => (button.getAttribute("aria-label") ?? button.textContent) === action)!.click();

  expect(setTaskDate).not.toHaveBeenCalled();
  expect(setTaskDetails).not.toHaveBeenCalled();
  expect(setTaskTitle).not.toHaveBeenCalled();
  expect(completeTask).not.toHaveBeenCalled();
  expect(onBack).not.toHaveBeenCalled();
  expect(showNotice).toHaveBeenCalledExactlyOnceWith("The date cannot be more than 1 year in the future.");

  date.value = "2027-10-04";
  date.dispatchEvent(new Event("input", { bubbles: true }));
  [...document.querySelectorAll("button")].find((button) => (button.getAttribute("aria-label") ?? button.textContent) === action)!.click();
  expect(setTaskDate).toHaveBeenCalledExactlyOnceWith("alice", "first", "2027-10-04");
  expect(onBack).toHaveBeenCalledOnce();
});

it.each(["title", "date", "details"] as const)("saves only the edited %s when the other field changes remotely", (field) => {
  const [task, setTask] = createSignal<Task>({ title: "Buy bread", details: "", completedAt: null, date: decodeTaskDate("2026-10-04") });
  dispose = render(() => (
    <TaskEditor
      taskId="first"
      userData={{ tasks: { first: task() }, repeatingTasks: {} }}
      session={{ status: "SignedIn", user: { userId: "alice", photoUrl: null } }}
      showNotice={vi.fn()}
      onBack={vi.fn()}
    />
  ), document.body);

  const input = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${field}"]`)!;
  input.value = field === "title" ? "Buy eggs" : field === "date" ? "2026-10-05" : "Two loaves";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  setTask(field === "title"
    ? { title: "Buy bread", details: "Remote details", completedAt: null, date: decodeTaskDate("2026-10-06") }
    : { title: "Buy milk", details: "", completedAt: null, date: decodeTaskDate("2026-10-04") });
  document.querySelector<HTMLButtonElement>('[aria-label="Save"]')!.click();

  if (field === "title") {
    expect(setTaskTitle).toHaveBeenCalledExactlyOnceWith("alice", "first", "Buy eggs");
    expect(setTaskDate).not.toHaveBeenCalled();
  } else if (field === "date") {
    expect(setTaskDate).toHaveBeenCalledExactlyOnceWith("alice", "first", "2026-10-05");
    expect(setTaskTitle).not.toHaveBeenCalled();
  } else {
    expect(setTaskDetails).toHaveBeenCalledExactlyOnceWith("alice", "first", "Two loaves");
    expect(setTaskDate).not.toHaveBeenCalled();
    expect(setTaskTitle).not.toHaveBeenCalled();
  }
  if (field !== "details") expect(setTaskDetails).not.toHaveBeenCalled();
});

it("can clear details and reports a failed save", async () => {
  const showNotice = vi.fn();
  vi.mocked(setTaskDetails).mockRejectedValueOnce(new Error("Offline"));
  dispose = render(() => (
    <TaskEditor taskId="first"
      userData={{ tasks: { first: { title: "Bread", details: "Two loaves", date: decodeTaskDate("2026-10-04"), completedAt: null } }, repeatingTasks: {} }}
      session={{ status: "SignedIn", user: { userId: "alice", photoUrl: null } }}
      showNotice={showNotice} onBack={vi.fn()} />
  ), document.body);
  const details = document.querySelector("textarea")!;
  details.value = "";
  details.dispatchEvent(new Event("input", { bubbles: true }));
  document.querySelector<HTMLButtonElement>('[aria-label="Save"]')!.click();
  expect(setTaskDetails).toHaveBeenCalledExactlyOnceWith("alice", "first", "");
  await Promise.resolve();
  expect(showNotice).toHaveBeenCalledExactlyOnceWith("Could not save task. Try again later.");
});

it.each(["incomplete", "completed"])("deletes a %s task without saving its draft", (state) => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  const task: Task = {
    title: "Rent", details: "Pay", date: decodeTaskDate("2026-01-31"),
    completedAt: state === "completed" ? Timestamp.now() : null,
  };
  const onBack = vi.fn();
  dispose = render(() => <TaskEditor taskId="first" userData={{ tasks: { first: task }, repeatingTasks: {} }}
    session={{ status: "SignedIn", user: { userId: "alice", photoUrl: null } }}
    showNotice={vi.fn()} onBack={onBack} />, document.body);
  const title = document.querySelector<HTMLInputElement>('[name="title"]')!;
  title.value = "Unsaved title";
  title.dispatchEvent(new Event("input", { bubbles: true }));
  const date = document.querySelector<HTMLInputElement>('[name="date"]')!;
  date.value = "";
  date.dispatchEvent(new Event("input", { bubbles: true }));
  [...document.querySelectorAll("button")].find((button) => button.textContent === "Delete")!.click();
  expect(confirm).toHaveBeenCalledExactlyOnceWith("Delete task?");
  expect(deleteTask).toHaveBeenCalledExactlyOnceWith("alice", "first");
  expect(setTaskTitle).not.toHaveBeenCalled();
  expect(setTaskDetails).not.toHaveBeenCalled();
  expect(setTaskDate).not.toHaveBeenCalled();
  expect(onBack).toHaveBeenCalledOnce();
});

it("reports a failed deletion", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  const showNotice = vi.fn();
  vi.mocked(deleteTask).mockRejectedValueOnce(new Error("Delete failed"));
  dispose = render(() => <TaskEditor taskId="first"
    userData={{ tasks: { first: { title: "Bread", details: "", date: decodeTaskDate("2026-10-04"), completedAt: Timestamp.now() } }, repeatingTasks: {} }}
    session={{ status: "SignedIn", user: { userId: "alice", photoUrl: null } }}
    showNotice={showNotice} onBack={vi.fn()} />, document.body);
  [...document.querySelectorAll("button")].find((button) => button.textContent === "Delete")!.click();
  await Promise.resolve();
  expect(showNotice).toHaveBeenCalledExactlyOnceWith("Could not delete task. Try again later.");
});

it("does not delete a task when deletion is canceled", () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const onBack = vi.fn();
  dispose = render(() => <TaskEditor taskId="first"
    userData={{ tasks: { first: { title: "Bread", details: "", date: decodeTaskDate("2026-10-04"), completedAt: null } }, repeatingTasks: {} }}
    session={{ status: "SignedIn", user: { userId: "alice", photoUrl: null } }}
    showNotice={vi.fn()} onBack={onBack} />, document.body);

  [...document.querySelectorAll("button")].find((button) => button.textContent === "Delete")!.click();

  expect(confirm).toHaveBeenCalledExactlyOnceWith("Delete task?");
  expect(deleteTask).not.toHaveBeenCalled();
  expect(onBack).not.toHaveBeenCalled();
});

it.each(["Save", "Complete"])("trims title and details when clicking %s", (action) => {
  dispose = render(() => <TaskEditor
      taskId="first"
      userData={{ tasks: { first: { title: "Original", details: "Original", date: decodeTaskDate("2026-10-04"), completedAt: null } }, repeatingTasks: {} }}
      session={{ status: "SignedIn", user: { userId: "alice", photoUrl: null } }}
      showNotice={vi.fn()} onBack={vi.fn()} />, document.body);

  const title = document.querySelector<HTMLInputElement>('[name="title"]')!;
  const details = document.querySelector<HTMLTextAreaElement>('[name="details"]')!;
  title.value = "  Buy  bread  ";
  title.dispatchEvent(new Event("input", { bubbles: true }));
  details.value = " \n  Whole grain\nTwo loaves  \n ";
  details.dispatchEvent(new Event("input", { bubbles: true }));
  expect(title.value).toBe("  Buy  bread  ");
  [...document.querySelectorAll("button")].find((button) => (button.getAttribute("aria-label") ?? button.textContent) === action)!.click();

  expect(setTaskTitle).toHaveBeenCalledExactlyOnceWith("alice", "first", "Buy  bread");
  expect(setTaskDetails).toHaveBeenCalledExactlyOnceWith("alice", "first", "Whole grain\nTwo loaves");
});
