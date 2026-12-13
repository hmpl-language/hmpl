function getDemoOutput(demo) {
  return demo.querySelector("[data-demo-output]");
}

function runTimedDemo(demo, button, result, delay = 1000, once = false) {
  if (
    demo.dataset.busy === "true" ||
    (once && demo.dataset.completed === "true")
  ) {
    return;
  }

  const output = getDemoOutput(demo);
  if (!output) return;

  demo.dataset.busy = "true";
  button.disabled = true;
  output.textContent = "Loading...";

  window.setTimeout(() => {
    output.textContent = typeof result === "function" ? result() : result;
    demo.dataset.busy = "false";
    if (once) demo.dataset.completed = "true";
    button.disabled = false;
  }, delay);
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-demo-action]");
  if (!button) return;

  const demo = button.closest("[data-demo]");
  if (!demo) return;

  switch (demo.dataset.demo) {
    case "click-counter": {
      const output = getDemoOutput(demo);
      output.textContent = String((Number(output.textContent) || 0) + 1);
      break;
    }
    case "repeat":
      if (demo.dataset.completed !== "true") {
        getDemoOutput(demo).textContent = "Request sent!";
        demo.dataset.completed = "true";
      }
      break;
    case "timer": {
      if (demo.dataset.running === "true") return;
      let seconds = Number(demo.dataset.seconds) || 0;
      if (seconds >= 10) return;

      demo.dataset.running = "true";
      button.disabled = true;
      const interval = window.setInterval(() => {
        seconds += 1;
        demo.dataset.seconds = String(seconds);
        getDemoOutput(demo).textContent = String(seconds);
        if (seconds >= 10) {
          window.clearInterval(interval);
          demo.dataset.running = "false";
          button.disabled = false;
        }
      }, 1000);
      break;
    }
    case "indicators":
      runTimedDemo(demo, button, "Access error!");
      break;
    case "request-result":
      runTimedDemo(
        demo,
        button,
        demo.dataset.result === "403" ? "Access error!" : "HTML from server"
      );
      break;
    case "main-example":
      runTimedDemo(demo, button, "HTML from server", 300, true);
      break;
  }
});

document.addEventListener("submit", (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;

  const demo = form.closest("[data-demo]");
  if (!demo) return;

  const button = form.querySelector("[type=submit]");
  const output = getDemoOutput(demo);
  if (!button || (!output && demo.dataset.demo !== "product-table")) return;

  if (demo.dataset.demo === "auto-body") {
    event.preventDefault();
    runTimedDemo(demo, button, () => {
      form.reset();
      return "Submitted!";
    });
    return;
  }

  if (demo.dataset.demo === "registration-form") {
    event.preventDefault();
    const login = form.elements.login.value;
    runTimedDemo(
      demo,
      button,
      () => {
        form.reset();
        return `Hello, ${login}!`;
      },
      300
    );
    return;
  }

  if (demo.dataset.demo === "product-table") {
    event.preventDefault();
    if (demo.dataset.busy === "true") return;

    const product = form.elements.product.value;
    const quantity = form.elements.quantity.value;
    const loadingRow = demo.querySelector("[data-demo-loading]");
    const tbody = demo.querySelector("tbody");
    demo.dataset.busy = "true";
    button.disabled = true;
    loadingRow.hidden = false;

    window.setTimeout(() => {
      const row = document.createElement("tr");
      const productCell = document.createElement("td");
      const quantityCell = document.createElement("td");
      productCell.textContent = product;
      quantityCell.textContent = quantity;
      row.append(productCell, quantityCell);
      tbody.insertBefore(row, loadingRow);
      loadingRow.hidden = true;
      form.reset();
      demo.dataset.busy = "false";
      button.disabled = false;
    }, 300);
  }
});
