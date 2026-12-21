const $ = selector => document.querySelector(selector);
const panel = $("#panel");
const page = location.pathname.slice(1);
document.querySelector('a[href="' + location.pathname + '"]').setAttribute("aria-current", "page");
document.body.className = page;

function heading(title, subtitle, tag) {
  document.title = title + " | Prism AI";
  $("h1").textContent = title;
  $("#intro").textContent = subtitle;
  $("#tag").textContent = tag;
}

async function api(path, value) {
  $("#error").textContent = "";
  const options = value === undefined ? {} : {method:"POST", body:JSON.stringify(value)};
  const response = await fetch(path, options);
  if (!response.ok) throw Error("Request failed");
  return response.json();
}
window.onunhandledrejection = () => {
  $("#error").textContent = "Could not reach the project. Check the local server and reload.";
};
