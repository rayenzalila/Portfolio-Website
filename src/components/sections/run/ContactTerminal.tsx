"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useForm, type FieldErrors, type Resolver } from "react-hook-form";
import { sendContact } from "@/app/actions/contact";
import { Magnetic } from "@/components/motion/Magnetic";
import { useMotionEnabled } from "@/components/motion/MotionProvider";
import { useArmed } from "@/components/motion/useArmed";
import { cn } from "@/lib/cn";
import type { ContactData, ContactField, ContactInput, ContactResult } from "@/lib/contact/schema";
import { CONTACT_TYPES } from "@/lib/contact/types";

gsap.registerPlugin(ScrollTrigger);

/* zod and the resolver load when the visitor first touches the form (focus) or submits, not
   with the page: they are ~60 KB gz that most visitors never need. The same schema still runs
   on every validation, and again in the Server Action. */
type FormResolver = Resolver<ContactInput, unknown, ContactData>;
let resolverPromise: Promise<FormResolver> | null = null;
const loadResolver = () =>
  (resolverPromise ??= Promise.all([
    import("@hookform/resolvers/zod"),
    import("@/lib/contact/schema"),
  ]).then(([{ zodResolver }, { ContactSchema }]) => zodResolver(ContactSchema) as FormResolver));
const lazyResolver: FormResolver = async (values, context, options) =>
  (await loadResolver())(values, context, options);

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "done"; result: ContactResult };

const FIELD_ORDER: ContactField[] = ["name", "email", "company", "type", "message"];

/**
 * `$ ./rayen --hire`: the contact form drawn as a terminal session. The prompts ARE the form:
 * real <label>s, inputs and a radio group, so it works with keyboard, screen readers and
 * without the terminal look ("use classic form" switches to a conventional layout, same form).
 * - Validation: react-hook-form + the shared zod schema on the client, the same schema again
 *   in the Server Action. Errors sit under each field (aria-describedby) and a summary is
 *   announced through an assertive live region; the output log is a polite one.
 * - Typing sequence, once per page load (motion on, no #hash): the command types itself, then
 *   the prompts appear one by one. Focusing any field jumps to the end.
 */
export function ContactTerminal({ locale, email }: { locale: "en" | "fr"; email: string }) {
  const t = useTranslations("run");
  const enabled = useMotionEnabled();
  const [classic, setClassic] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [summary, setSummary] = useState("");
  const [, startTransition] = useTransition();
  const rootRef = useRef<HTMLFormElement>(null);
  const armed = useArmed(rootRef);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const playedRef = useRef(false);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<ContactInput, unknown, ContactData>({
    resolver: lazyResolver,
    defaultValues: { name: "", email: "", company: "", message: "", website: "", locale },
    reValidateMode: "onChange",
  });

  /* ── typing sequence ── */
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!enabled || !armed || !root || playedRef.current || window.location.hash.length > 1) return;

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root);
      const chars = q("[data-char]");
      const caret = q("[data-caret]");
      const lines = q("[data-line]");
      gsap.set(chars, { opacity: 0 });
      gsap.set(caret, { opacity: 1 });
      gsap.set(lines, { opacity: 0, y: 6 });

      const tl = gsap.timeline({
        paused: true,
        onComplete: () => {
          playedRef.current = true;
          gsap.set([...chars, ...lines], { clearProps: "opacity,transform" });
          gsap.set(caret, { clearProps: "opacity" });
        },
      });
      tl.to(chars, { opacity: 1, duration: 0.01, stagger: 0.05 }, 0.2)
        .to(caret, { opacity: 0, duration: 0.01 }, ">0.25")
        .to(lines, { opacity: 1, y: 0, duration: 0.35, stagger: 0.08, ease: "power2.out" }, "<");
      tlRef.current = tl;

      ScrollTrigger.create({
        trigger: root,
        start: "top 75%",
        once: true,
        onEnter: () => tl.play(),
      });
    }, root);

    return () => {
      ctx.revert();
      tlRef.current = null;
    };
  }, [enabled, armed]);

  const finish = () => {
    const tl = tlRef.current;
    if (tl && !playedRef.current) tl.progress(1);
  };

  /* ── submit ── */
  const errorText = (key?: string) => (key ? t(`errors.${key}` as "errors.name.short") : "");

  const onInvalid = (errs: FieldErrors<ContactInput>) => {
    const bad = FIELD_ORDER.filter((f) => errs[f]);
    setSummary(
      t("errors.summary", {
        count: bad.length,
        fields: bad.map((f) => t(`fields.${f}`)).join(", "),
      }),
    );
  };

  const onValid = (values: ContactData) => {
    setSummary("");
    setStatus({ kind: "sending" });
    startTransition(async () => {
      let result: ContactResult;
      try {
        result = await sendContact(values);
      } catch {
        result = { ok: false, error: "send" };
      }
      if (!result.ok && result.error === "invalid" && result.fields) {
        for (const [field, key] of Object.entries(result.fields)) {
          setError(field as ContactField, { message: key });
        }
      }
      setStatus({ kind: "done", result });
    });
  };

  const again = () => {
    reset();
    setStatus({ kind: "idle" });
    rootRef.current?.querySelector<HTMLInputElement>("input[name=name]")?.focus();
  };

  const sending = status.kind === "sending";
  const delivered = status.kind === "done" && status.result.ok;

  /* ── layout per view ── */
  const s = classic
    ? {
        form: "font-sans text-base leading-normal",
        row: "flex flex-col gap-1.5",
        label: "text-sm text-fg-2 first-letter:uppercase",
        input:
          "w-full rounded-lg border border-line bg-bg px-3 py-2.5 text-fg transition-colors hover:border-muted",
        chip: "rounded-full border border-line px-3.5 py-1.5 text-sm text-fg-2 hocus:border-muted has-[:focus-visible]:border-muted has-[:checked]:border-signal has-[:checked]:bg-signal has-[:checked]:text-on-signal",
        fields: "flex flex-col gap-5",
      }
    : {
        form: "font-mono text-sm leading-8",
        row: "flex flex-wrap items-start gap-x-2.5 sm:flex-nowrap",
        label: "w-full shrink-0 text-fn sm:w-auto sm:min-w-[110px]",
        input:
          "min-w-0 flex-1 border-0 border-b border-line bg-transparent py-1 leading-6 text-fg transition-colors hover:border-muted focus:border-signal",
        chip: "cursor-pointer rounded px-2 text-muted transition-colors hocus:text-fg has-[:focus-visible]:text-fg has-[:checked]:bg-signal has-[:checked]:text-on-signal",
        fields: "flex flex-col gap-y-1",
      };

  const field = (name: ContactField, control: ReactNode, extra?: ReactNode) => (
    <div data-line>
      <div className={s.row}>
        <label htmlFor={`contact-${name}`} className={s.label}>
          {!classic && <span aria-hidden="true">? </span>}
          {t(`fields.${name}`)}
          {name === "company" && <span className="text-cm"> {t("fields.companyOptional")}</span>}
        </label>
        {control}
      </div>
      {extra}
      <FieldError
        id={`contact-${name}-error`}
        text={errorText(errors[name]?.message)}
        classic={classic}
      />
    </div>
  );

  const aria = (name: ContactField) => ({
    id: `contact-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `contact-${name}-error` : undefined,
  });

  return (
    <form
      ref={rootRef}
      noValidate
      aria-label={t("formLabel")}
      onFocusCapture={() => {
        finish();
        void loadResolver();
      }}
      onSubmit={handleSubmit(onValid, onInvalid)}
      className={cn("relative rounded-[14px] border border-line bg-surface p-6", s.form)}
    >
      {!classic && (
        <p className="text-muted">
          {t("prompt")} <span className="sr-only">{t("command")}</span>
          <span aria-hidden="true" className="text-fg">
            {[...t("command")].map((c, i) => (
              <span key={i} data-char>
                {c}
              </span>
            ))}
            <span
              data-caret
              className="rz-caret ml-0.5 inline-block h-[1.1em] w-[0.6ch] translate-y-[0.2em] bg-signal opacity-0"
            />
          </span>
        </p>
      )}

      <fieldset
        disabled={sending || delivered}
        className={cn("min-w-0", s.fields, classic ? "" : "mt-1")}
      >
        {field(
          "name",
          <input
            type="text"
            autoComplete="name"
            className={s.input}
            {...aria("name")}
            {...register("name")}
          />,
        )}
        {field(
          "email",
          <input
            type="email"
            autoComplete="email"
            inputMode="email"
            className={s.input}
            {...aria("email")}
            {...register("email")}
          />,
        )}
        {field(
          "company",
          <input
            type="text"
            autoComplete="organization"
            className={s.input}
            {...aria("company")}
            {...register("company")}
          />,
        )}

        <fieldset
          data-line
          aria-invalid={errors.type ? true : undefined}
          aria-describedby={errors.type ? "contact-type-error" : undefined}
          className="min-w-0"
        >
          <legend className="sr-only">{t("fields.type")}</legend>
          <div className={s.row}>
            <span aria-hidden="true" className={s.label}>
              {!classic && "? "}
              {t("fields.type")}
            </span>
            <div className={cn("flex flex-wrap", classic ? "gap-2" : "gap-x-2.5 gap-y-1")}>
              {CONTACT_TYPES.map((type) => (
                <label
                  key={type}
                  className={cn(
                    "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-signal has-[:focus-visible]:outline-solid",
                    s.chip,
                  )}
                >
                  <input type="radio" value={type} className="sr-only" {...register("type")} />
                  {t(`types.${type}`)}
                </label>
              ))}
            </div>
          </div>
          <FieldError
            id="contact-type-error"
            text={errorText(errors.type?.message)}
            classic={classic}
          />
        </fieldset>

        {field(
          "message",
          <textarea
            rows={2}
            className={cn(
              s.input,
              "[field-sizing:content] max-h-[16lh] min-h-[2lh] resize-none",
              classic && "min-h-[5lh]",
            )}
            {...aria("message")}
            {...register("message")}
          />,
        )}

        {/* Honeypot: off-screen, out of the tab order, hidden from assistive tech. */}
        <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
          <label htmlFor="contact-website">{t("honeypot")}</label>
          <input
            id="contact-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            {...register("website")}
          />
        </div>
      </fieldset>

      <p aria-live="assertive" className="sr-only">
        {summary}
      </p>

      <div data-line className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            finish();
            setClassic((c) => !c);
          }}
          className="rz-link-u font-mono text-xs text-muted hocus:text-fg"
        >
          {classic ? t("viewTerminal") : t("viewClassic")}
        </button>
        <Magnetic>
          <button
            type="submit"
            disabled={sending || delivered}
            className="rounded-lg bg-signal px-[18px] py-3 font-mono leading-5 font-medium text-on-signal transition-[opacity,scale] duration-150 enabled:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 hocus:opacity-90"
          >
            {classic ? (
              t("send")
            ) : (
              <>
                <span aria-hidden="true">↵ </span>
                {t("execute")}
              </>
            )}
          </button>
        </Magnetic>
      </div>

      <div role="status" aria-live="polite" className="font-mono text-[13px] leading-7">
        {status.kind !== "idle" && (
          <div className="mt-4 border-t border-line pt-3">
            {sending ? (
              <p className="text-muted">
                {t("out.sending")}
                <span
                  aria-hidden="true"
                  className="rz-caret ml-1 inline-block h-[1em] w-[0.6ch] translate-y-[0.15em] bg-signal"
                />
              </p>
            ) : (
              <Output
                result={(status as { result: ContactResult }).result}
                email={email}
                onAgain={again}
              />
            )}
          </div>
        )}
      </div>
    </form>
  );
}

function FieldError({ id, text, classic }: { id: string; text: string; classic: boolean }) {
  if (!text) return null;
  return (
    <p
      id={id}
      className={cn(
        "text-xs leading-6 text-signal-fg",
        classic ? "mt-1 font-sans" : "sm:pl-[120px]",
      )}
    >
      <span aria-hidden="true">✗ </span>
      {text}
    </p>
  );
}

function Output({
  result,
  email,
  onAgain,
}: {
  result: ContactResult;
  email: string;
  onAgain: () => void;
}) {
  const t = useTranslations("run.out");
  if (result.ok) {
    return (
      <>
        <p className="text-muted">{t("sending")}</p>
        <p className="text-str">{t("delivered")}</p>
        {result.dryRun && <p className="text-cm">{t("dryRun")}</p>}
        <button type="button" onClick={onAgain} className="rz-link-u mt-1 text-muted hocus:text-fg">
          $ {t("again")}
        </button>
      </>
    );
  }
  if (result.error === "rate") {
    return <p className="text-signal-fg">{t("rate", { minutes: result.retryAfter ?? 10 })}</p>;
  }
  if (result.error === "invalid") return <p className="text-signal-fg">{t("invalid")}</p>;
  return (
    <p className="text-signal-fg">
      {t("send")}{" "}
      <a href={`mailto:${email}`} className="text-fg underline underline-offset-4">
        {email}
      </a>
    </p>
  );
}
