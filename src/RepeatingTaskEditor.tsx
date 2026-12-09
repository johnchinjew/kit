import { BackIcon } from "./icons";
import Field from "./components/Field";
import Fieldset from "./components/Fieldset";
import Input from "./components/Input";
import Select from "./components/Select";
import TextArea from "./components/TextArea";
import IconButton from "./components/IconButton";
import TextButton from "./components/TextButton";
import { createSignal, onCleanup, onMount, useContext, type JSX } from "solid-js";
import { isBackShortcut, isSaveShortcut } from "./shortcuts";
import { maxInterval, type IntervalUnit, type Schedule } from "./repeatingTask";
import type { SignedIn } from "./session";
import { TodayContext, decodeTaskDate, taskDateOneYearAfter, taskDateToday, type TaskDate } from "./taskDate";
import {
  deleteRepeatingTask,
  setRepeatingTaskSchedule,
  setRepeatingTaskDetails,
  setRepeatingTaskTitle,
  type UserData,
} from "./userData";

type RepeatingTaskDraft = {
  title: string;
  details: string;
  schedule: ScheduleDraft;
};

type ScheduleDraft = {
  nextDate: string;
  interval: number;
  intervalUnit: IntervalUnit;
  anchorDate: TaskDate;
};

export default function RepeatingTaskEditor(props: {
  repeatingTaskId: string;
  userData: UserData;
  session: SignedIn;
  showNotice: (message: string) => void;
  onBack: () => void;
}) {
  // Use this for UI that needs to be updated when today's date changes.
  const today = useContext(TodayContext);

  // Capture the repeating task when the editor opens so unmodified fields don't overwrite remote edits.
  const initialRepeatingTask = props.userData.repeatingTasks[props.repeatingTaskId]!;
  const [draft, setDraft] = createSignal<RepeatingTaskDraft>(initialRepeatingTask);

  const hasChanges = () => draft().title !== initialRepeatingTask.title ||
    draft().details !== initialRepeatingTask.details ||
    draft().schedule.nextDate !== initialRepeatingTask.schedule.nextDate ||
    draft().schedule.interval !== initialRepeatingTask.schedule.interval ||
    draft().schedule.intervalUnit !== initialRepeatingTask.schedule.intervalUnit;

  const onChangeTitle: JSX.EventHandler<HTMLInputElement, InputEvent> = (event) => {
    setDraft((current) => ({
      ...current,
      title: event.currentTarget.value
    }));
  };

  const onChangeDetails: JSX.EventHandler<HTMLTextAreaElement, InputEvent> = (event) => {
    setDraft((current) => ({ ...current, details: event.currentTarget.value }));
  };

  const onChangeNextDate: JSX.EventHandler<HTMLInputElement, InputEvent> = (event) => {
    setDraft((current) => ({
      ...current,
      schedule: {
        ...current.schedule,
        nextDate: event.currentTarget.value
      }
    }));
  };

  const onChangeIntervalUnit: JSX.EventHandler<HTMLSelectElement, Event> = (event) => {
    const intervalUnit = event.currentTarget.value as IntervalUnit;
    setDraft((current) => ({
      ...current,
      schedule: {
        ...current.schedule,
        intervalUnit,
        interval: Math.min(current.schedule.interval, maxInterval(intervalUnit))
      }
    }));
  };

  const onChangeInterval: JSX.EventHandler<HTMLInputElement, InputEvent> = (event) => {
    setDraft((current) => ({
      ...current,
      schedule: {
        ...current.schedule,
        interval: event.currentTarget.valueAsNumber
      }
    }));
  };

  const saveAndBack = () => {
    if (!saveSchedule()) return;
    saveTitle();
    saveDetails();
    props.onBack();
  };

  const cancelAndBack = () => {
    if (hasChanges() && !window.confirm("Discard changes?")) return;
    props.onBack();
  };

  onMount(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (isSaveShortcut(event)) {
        event.preventDefault();
        saveAndBack();
      } else if (isBackShortcut(event)) {
        event.preventDefault();
        cancelAndBack();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    onCleanup(() => window.removeEventListener("keydown", onKeyDown));
  });

  const onClickDelete: JSX.EventHandler<HTMLButtonElement, MouseEvent> = () => {
    if (!window.confirm("Delete repeating task?")) return;
    void deleteRepeatingTask(props.session.user.userId, props.repeatingTaskId).catch(() => {
      props.showNotice("Could not delete repeating task. Try again later.");
    });
    props.onBack();
  };

  function saveTitle() {
    const title = draft().title.trim();
    if (title !== initialRepeatingTask.title) {
      void setRepeatingTaskTitle(props.session.user.userId, props.repeatingTaskId, title).catch(() => {
        props.showNotice("Could not save repeating task. Try again later.");
      });
    }
  }

  function saveDetails() {
    const details = draft().details.trim();
    if (details !== initialRepeatingTask.details) {
      void setRepeatingTaskDetails(props.session.user.userId, props.repeatingTaskId, details).catch(() => {
        props.showNotice("Could not save repeating task. Try again later.");
      });
    }
  }

  // Validate and save schedule changes. Return false if the schedule is invalid.
  function saveSchedule() {
    const { nextDate, interval, intervalUnit, anchorDate } = draft().schedule;

    const nextDateChanged = nextDate !== initialRepeatingTask.schedule.nextDate;
    const intervalUnitChanged = intervalUnit !== initialRepeatingTask.schedule.intervalUnit;
    const intervalChanged = interval !== initialRepeatingTask.schedule.interval;
    const scheduleChanged = nextDateChanged || intervalUnitChanged || intervalChanged;
    if (!scheduleChanged) return true;

    let validatedNextDate: TaskDate;
    try {
      validatedNextDate = decodeTaskDate(nextDate);
    } catch {
      props.showNotice("A next date is required.");
      return false;
    }
    if (validatedNextDate > taskDateOneYearAfter(taskDateToday())) {
      props.showNotice("The next date cannot be more than 1 year in the future.");
      return false;
    }
    if (!Number.isInteger(interval) || interval < 1 || interval > maxInterval(intervalUnit)) {
      props.showNotice(`The interval must be a number from 1 to ${maxInterval(intervalUnit)}.`);
      return false;
    }

    const schedule: Schedule = {
      nextDate: validatedNextDate,
      interval,
      intervalUnit,
      anchorDate: nextDateChanged || intervalUnitChanged ? validatedNextDate : anchorDate,
    };
    void setRepeatingTaskSchedule(props.session.user.userId, props.repeatingTaskId, schedule).catch(() => {
      props.showNotice("Could not save repeating task. Try again later.");
    });
    return true;
  }

  return (
    <main class="mx-auto grid w-full max-w-lg gap-4 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <div class="justify-self-start">
        <IconButton aria-label="Save" onClick={saveAndBack}><BackIcon /></IconButton>
      </div>
      <Field label="Title">
        <Input
          name="title"
          type="text"
          value={draft().title}
          onInput={onChangeTitle}
        />
      </Field>
      <Field label="Details">
        <TextArea
          name="details"
          value={draft().details}
          onInput={onChangeDetails}
        />
      </Field>
      <Field label="Repeats next on">
        <Input
          name="nextDate"
          type="date"
          max={taskDateOneYearAfter(today())}
          value={draft().schedule.nextDate}
          onInput={onChangeNextDate}
        />
      </Field>
      <Fieldset legend="Repeats every">
        <div class="grid grid-cols-2 gap-2">
          <Input
            name="interval"
            type="number"
            min="1"
            max={maxInterval(draft().schedule.intervalUnit)}
            value={draft().schedule.interval}
            onInput={onChangeInterval}
          />
          <Select
            name="intervalUnit"
            value={draft().schedule.intervalUnit}
            onChange={onChangeIntervalUnit}
          >
            <option value="Days">Days</option>
            <option value="Weeks">Weeks</option>
            <option value="Months">Months</option>
            <option value="Years">Years</option>
          </Select>
        </div>
      </Fieldset>
      <div class="justify-self-end">
        <TextButton variant="danger" onClick={onClickDelete}>
          Delete
        </TextButton>
      </div>
    </main>
  );
}
