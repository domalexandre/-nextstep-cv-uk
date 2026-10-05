import { createFileRoute } from "@tanstack/react-router";
import { Block, ContentPage } from "@/components/site/ContentPage";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    meta: [
      { title: "Cookie Policy | NextStep CV UK" },
      {
        name: "description",
        content: "How NextStep CV UK uses cookies and browser storage.",
      },
      { property: "og:title", content: "Cookie Policy | NextStep CV UK" },
      {
        property: "og:description",
        content: "Clear information about essential cookies and browser storage.",
      },
    ],
  }),
  component: () => (
    <ContentPage
      title="Cookie Policy"
      intro="Last updated: 18 August 2026. This policy explains how we use cookies and similar browser storage."
    >
      <Block heading="Essential storage">
        <p>
          We use essential browser storage to keep you signed in, protect your session and remember
          the CV you are editing. The service cannot provide account features without this storage.
        </p>
      </Block>
      <Block heading="Preferences">
        <p>
          We may store choices such as your selected CV template, editing preferences or language so
          that the application behaves consistently when you return.
        </p>
      </Block>
      <Block heading="Analytics and marketing">
        <p>
          We do not currently set optional advertising cookies. If optional analytics or marketing
          cookies are introduced, we will update this policy and request consent where UK law
          requires it.
        </p>
      </Block>
      <Block heading="Payments and third parties">
        <p>
          When paid plans become available, our payment provider may use strictly necessary cookies
          to process payments securely, prevent fraud and manage checkout. Card details will not be
          stored by NextStep CV UK.
        </p>
      </Block>
      <Block heading="Managing storage">
        <p>
          You can remove cookies and site data through your browser settings. Removing essential
          authentication storage will sign you out and may clear unsaved local changes.
        </p>
      </Block>
    </ContentPage>
  ),
});
