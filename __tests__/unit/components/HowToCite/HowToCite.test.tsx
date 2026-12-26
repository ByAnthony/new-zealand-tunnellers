import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { HowToCite } from "@/components/HowToCite/HowToCite";
import type { Summary } from "@/types/tunneller";

Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn().mockResolvedValue("Mocked write text"),
    readText: jest.fn().mockResolvedValue("Mocked clipboard text"),
  },
});

global.alert = jest.fn();

describe("HowToCite", () => {
  test("omits the access date from server HTML and adds it after hydration", async () => {
    const { renderToString } = await import("react-dom/server");
    const { hydrateRoot } = await import("react-dom/client");
    const { act } = await import("react");
    const element = <HowToCite title="Beneath Artois Fields" locale="en" />;
    const container = document.createElement("div");
    container.innerHTML = renderToString(element);
    document.body.appendChild(container);
    expect(container).not.toHaveTextContent("Accessed");

    const onRecoverableError = jest.fn();
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, element, { onRecoverableError });
    });

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container).toHaveTextContent(/\(Accessed: .+ \d{4}\)/);
    act(() => root?.unmount());
    container.remove();
  });

  test("italicizes the site title for regular page citations", () => {
    const { container } = render(
      <HowToCite title="Beneath Artois Fields" locale="en" />,
    );

    const emphasized = Array.from(container.querySelectorAll("em")).map(
      (element) => element.textContent,
    );

    expect(emphasized).toContain("New Zealand Tunnellers");
    expect(container.querySelector("p")).toHaveTextContent(
      "New Zealand Tunnellers, 2009.",
    );
  });

  test("italicizes the book title instead of the site title for book citations", () => {
    const { container } = render(
      <HowToCite
        chapterTitle="Prologue"
        pathname="/book/chapter-0-prologue"
        locale="en"
      />,
    );

    const emphasized = Array.from(container.querySelectorAll("em")).map(
      (element) => element.textContent,
    );

    expect(emphasized).toContain("Kiwis Dig Tunnels Too");
    expect(emphasized).not.toContain("New Zealand Tunnellers");
    expect(container.querySelector("p")).toHaveTextContent(
      "New Zealand Tunnellers, 2017.",
    );
  });

  test("shows English success alert on clipboard copy", async () => {
    jest.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);

    const alertSpy = jest.spyOn(window, "alert").mockImplementation(() => {});

    render(<HowToCite />);

    const copyButton = screen.getByRole("button", {
      name: "Copy to clipboard",
    });
    expect(copyButton.querySelector("img")).toHaveAttribute("width", "384");
    expect(copyButton.querySelector("img")).toHaveAttribute("height", "516");
    fireEvent.click(copyButton);

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        "How to cite has been copied to clipboard",
      );
    });

    alertSpy.mockRestore();
    jest.restoreAllMocks();
  });

  test("copies the same plain text rendered for a regular citation", async () => {
    const writeTextSpy = jest
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined);

    const { container } = render(
      <HowToCite title="Beneath Artois Fields" locale="en" />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Copy to clipboard" }));

    await waitFor(() => {
      expect(writeTextSpy).toHaveBeenCalledWith(
        container.querySelector("p")?.textContent,
      );
    });

    jest.restoreAllMocks();
  });

  test("copies the same plain text rendered for a book citation", async () => {
    const writeTextSpy = jest
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined);

    const { container } = render(
      <HowToCite
        chapterTitle="Prologue"
        pathname="/kiwis-dig-tunnels-too/prologue/"
        locale="en"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Copy to clipboard" }));

    await waitFor(() => {
      expect(writeTextSpy).toHaveBeenCalledWith(
        container.querySelector("p")?.textContent,
      );
    });

    const copiedText =
      writeTextSpy.mock.calls[writeTextSpy.mock.calls.length - 1][0];

    expect(copiedText).toContain(
      "www.nztunnellers.com/kiwis-dig-tunnels-too/prologue/",
    );

    jest.restoreAllMocks();
  });

  test("clipboard error", async () => {
    jest
      .spyOn(navigator.clipboard, "writeText")
      .mockRejectedValue(new Error("Clipboard error"));

    const alertSpy = jest.spyOn(window, "alert").mockImplementation(() => {});

    render(<HowToCite />);

    fireEvent.click(screen.getByRole("button", { name: "Copy to clipboard" }));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        "Failed to copy to clipboard. Please try selecting and copying the text manually.",
      );
    });

    alertSpy.mockRestore();
    jest.restoreAllMocks();
  });

  test("shows French success alert on clipboard copy", async () => {
    jest.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);

    const alertSpy = jest.spyOn(window, "alert").mockImplementation(() => {});

    render(<HowToCite locale="fr" />);

    fireEvent.click(
      screen.getByRole("button", { name: "Copier dans le presse-papiers" }),
    );

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        "Comment citer a été copié dans le presse-papiers",
      );
    });

    alertSpy.mockRestore();
    jest.restoreAllMocks();
  });

  test("shows French error alert on clipboard failure", async () => {
    jest
      .spyOn(navigator.clipboard, "writeText")
      .mockRejectedValue(new Error("Clipboard error"));

    const alertSpy = jest.spyOn(window, "alert").mockImplementation(() => {});

    render(<HowToCite locale="fr" />);

    fireEvent.click(
      screen.getByRole("button", { name: "Copier dans le presse-papiers" }),
    );

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        "Échec de la copie dans le presse-papiers. Veuillez essayer de sélectionner et de copier le texte manuellement.",
      );
    });

    alertSpy.mockRestore();
    jest.restoreAllMocks();
  });

  test("console error is called in development mode when clipboard fails", async () => {
    const originalEnv = process.env.NODE_ENV;
    Object.defineProperty(process.env, "NODE_ENV", {
      value: "development",
      writable: true,
      configurable: true,
    });

    jest
      .spyOn(navigator.clipboard, "writeText")
      .mockRejectedValue(new Error("Clipboard error"));

    const alertSpy = jest.spyOn(window, "alert").mockImplementation(() => {});
    const consoleErrorSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    render(<HowToCite />);

    fireEvent.click(screen.getByRole("button", { name: "Copy to clipboard" }));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        "Failed to copy to clipboard. Please try selecting and copying the text manually.",
      );
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Failed to copy: ",
        expect.any(Error),
      );
    });

    alertSpy.mockRestore();
    consoleErrorSpy.mockRestore();
    Object.defineProperty(process.env, "NODE_ENV", {
      value: originalEnv,
      writable: true,
      configurable: true,
    });
    jest.restoreAllMocks();
  });

  test("renders chapter citation with only a chapter number when path has no title", () => {
    render(
      <HowToCite pathname="/kiwis-dig-tunnels-too/chapter-1" locale="en" />,
    );

    expect(screen.getByText(/Chapter 1:/)).toBeInTheDocument();
  });

  test("renders chapter citation with chapter number and title", () => {
    render(
      <HowToCite
        pathname="/kiwis-dig-tunnels-too/chapter-1-the-tunnellers-from-the-antipodes"
        locale="en"
      />,
    );

    expect(
      screen.getByText(/Chapter 1: The tunnellers from the antipodes/),
    ).toBeInTheDocument();
  });

  test("renders tunneller citation without timeline", () => {
    const tunneller: Summary = {
      serial: "1/1000",
      name: { forename: "John", surname: "Smith" },
      birth: "1886",
      death: "1966",
    };

    render(
      <HowToCite summary={tunneller} tunnellerSlug="harry-corrin--4_1415" />,
    );

    expect(screen.getByText(/John Smith/)).toBeInTheDocument();
    expect(screen.queryByText(/Anthony Byledbal/)).not.toBeInTheDocument();
  });

  test("renders non-chapter citation for a prologue path", () => {
    render(
      <HowToCite pathname="/fr/kiwis-dig-tunnels-too/prologue" locale="fr" />,
    );

    expect(screen.getByText(/Prologue/)).toBeInTheDocument();
  });

  test("renders empty citation title when pathname resolves to no segment", () => {
    render(<HowToCite pathname="/" locale="en" />);

    expect(screen.getByText(/Anthony Byledbal/)).toBeInTheDocument();
  });

  test("renders timeline citation for a tunneller", () => {
    const tunneller: Summary = {
      serial: "1/1000",
      name: { forename: "John", surname: "Smith" },
      birth: "1886",
      death: "1966",
    };

    render(
      <HowToCite
        summary={tunneller}
        timeline={true}
        tunnellerSlug="harry-corrin--4_1415"
      />,
    );

    expect(
      screen.getByText(/World War I Timeline of John Smith/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Anthony Byledbal/)).not.toBeInTheDocument();
  });

  test("renders French timeline citation with French prefix", () => {
    const tunneller: Summary = {
      serial: "1/1000",
      name: { forename: "John", surname: "Smith" },
      birth: "1886",
      death: "1966",
    };

    render(
      <HowToCite
        summary={tunneller}
        timeline={true}
        tunnellerSlug="harry-corrin--4_1415"
        locale="fr"
      />,
    );

    expect(
      screen.getByText(/Chronologie de la guerre de John Smith/),
    ).toBeInTheDocument();
  });

  test("English URL has no locale prefix for tunneller profile", () => {
    render(<HowToCite tunnellerSlug="harry-corrin--4_1415" locale="en" />);

    expect(screen.getByText(/nztunnellers/)).toBeInTheDocument();
    expect(screen.queryByText(/\/en\//)).not.toBeInTheDocument();
  });

  test("renders real word break tags inside citation URLs", () => {
    const { container } = render(
      <HowToCite title="Beneath Artois Fields" locale="en" />,
    );

    expect(container.querySelectorAll("p wbr").length).toBeGreaterThan(0);
    expect(container.querySelector("p")?.textContent).toContain(
      "www.nztunnellers.com/history/beneath-artois-fields/",
    );
    expect(container.querySelector("p")?.textContent).not.toContain("wbr");
  });

  test("French URL includes /fr/ prefix for tunneller profile", () => {
    render(<HowToCite tunnellerSlug="harry-corrin--4_1415" locale="fr" />);

    expect(screen.getByText(/\/fr\//)).toBeInTheDocument();
  });

  test("French URL includes /fr/ prefix for timeline", () => {
    const tunneller: Summary = {
      serial: "1/1000",
      name: { forename: "John", surname: "Smith" },
      birth: "1886",
      death: "1966",
    };

    render(
      <HowToCite
        summary={tunneller}
        timeline={true}
        tunnellerSlug="harry-corrin--4_1415"
        locale="fr"
      />,
    );

    expect(screen.getByText(/\/fr\//)).toBeInTheDocument();
  });

  test("French URL includes /fr/ prefix for history chapter", () => {
    render(<HowToCite title="The Tunnellers" locale="fr" />);

    expect(screen.getByText(/\/fr\//)).toBeInTheDocument();
  });

  test("French URL includes /fr/ prefix for pathname", () => {
    render(
      <HowToCite pathname="/fr/kiwis-dig-tunnels-too/chapter-1" locale="fr" />,
    );

    expect(screen.getByText(/\/fr\//)).toBeInTheDocument();
  });
});
