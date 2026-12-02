import { branches, experience } from "@/data/experience";
import { profile } from "@/data/profile";
import type { Project } from "@/data/projects";
import { skills, toolsById } from "@/data/skills";
import type { AppLocale } from "@/i18n/routing";
import { absoluteUrl, localePath } from "./index";

/**
 * schema.org JSON-LD, built from src/data so it never drifts from what the page shows.
 * Stable @id values let the project pages point at the same Person node as the home page.
 */

const PERSON_ID = absoluteUrl("/#person");
const WEBSITE_ID = absoluteUrl("/#website");

const JOB_TITLE: Record<AppLocale, string> = {
  en: "Software Engineer",
  fr: "Ingénieur logiciel",
};

/** Tools drawn in the skills tree: what I claim to know, in tree order. */
function knowsAbout(): string[] {
  return skills.flatMap((d) => d.tools.filter((t) => t.inTree).map((t) => t.label));
}

function currentEmployer() {
  const role = experience.find((e) => e.kind === "work" && e.end === null);
  if (!role) return undefined;
  const org = branches.find((b) => b.id === role.branch)?.org;
  return org ? { "@type": "Organization", name: org } : undefined;
}

export function personGraph(locale: AppLocale) {
  const name = `${profile.firstName} ${profile.lastName}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: absoluteUrl(localePath(locale)),
        name,
        inLanguage: locale,
        publisher: { "@id": PERSON_ID },
      },
      {
        "@type": "Person",
        "@id": PERSON_ID,
        name,
        givenName: profile.firstName,
        familyName: profile.lastName,
        url: absoluteUrl(localePath(locale)),
        image: absoluteUrl(`/${locale}/opengraph-image/card`),
        jobTitle: JOB_TITLE[locale],
        email: `mailto:${profile.contact.email}`,
        address: {
          "@type": "PostalAddress",
          addressLocality: profile.location.city,
          addressCountry: profile.location.countryCode,
        },
        alumniOf: {
          "@type": "CollegeOrUniversity",
          name: profile.education.school,
          address: {
            "@type": "PostalAddress",
            addressLocality: profile.location.city,
            addressCountry: profile.location.countryCode,
          },
        },
        hasCredential: {
          "@type": "EducationalOccupationalCredential",
          credentialCategory: "degree",
          name: profile.education.degree,
          recognizedBy: { "@type": "CollegeOrUniversity", name: profile.education.school },
        },
        worksFor: currentEmployer(),
        knowsAbout: knowsAbout(),
        knowsLanguage: profile.languages.map((l) => l.code),
        sameAs: [profile.contact.linkedin, profile.contact.github],
      },
    ],
  };
}

/** Languages of the stack, for SoftwareSourceCode.programmingLanguage. */
const PROGRAMMING_LANGUAGES = new Set(["typescript", "javascript", "php", "python", "sql"]);

export function projectGraph(project: Project, locale: AppLocale) {
  const url = absoluteUrl(localePath(locale, `/work/${project.slug}`));
  const labels = project.stack.map((id) => toolsById.get(id)?.label ?? id);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["CreativeWork", "SoftwareSourceCode"],
        "@id": `${url}#work`,
        url,
        name: project.name,
        headline: project.name,
        description: project.oneLiner[locale],
        abstract: project.oneLiner[locale],
        inLanguage: locale,
        dateCreated: String(project.year),
        creativeWorkStatus: project.status === "in-build" ? "Draft" : "Published",
        image: absoluteUrl(`${localePath(locale, `/work/${project.slug}`)}/opengraph-image/card`),
        author: { "@id": PERSON_ID },
        creator: { "@id": PERSON_ID },
        programmingLanguage: project.stack
          .filter((id) => PROGRAMMING_LANGUAGES.has(id))
          .map((id) => toolsById.get(id)?.label ?? id),
        keywords: labels.join(", "),
        ...(project.links.repo && { codeRepository: project.links.repo }),
        ...(project.links.live && { sameAs: project.links.live }),
        isPartOf: { "@id": WEBSITE_ID },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: `${profile.firstName} ${profile.lastName}`,
            item: absoluteUrl(localePath(locale)),
          },
          { "@type": "ListItem", position: 2, name: project.name, item: url },
        ],
      },
    ],
  };
}
