const courses = ['Applied Electronics and Instrumentation', 'Civil Engineering', 'Chemical Engineering', 'Electronics and Communication', 'Mechanical Engineering', 'Computer Science and Design'];
const search = document.querySelector('#course-search');
function renderCourses() {
  const matches = courses.filter(course => course.toLowerCase().includes(search.value.trim().toLowerCase()));
  document.querySelector('#course-rows').replaceChildren(...matches.map(course => {
    const row = document.createElement('tr');
    for (const value of [course, 'B.Tech', 'Confirm current intake']) {
      const cell = document.createElement('td'); cell.textContent = value; row.append(cell);
    }
    return row;
  }));
  document.querySelector('#course-count').textContent = matches.length ? `${matches.length} of 6 programmes shown` : 'No matching courses. Try another subject or clear your search.';
}
search.addEventListener('input', renderCourses); renderCourses();
const saveButton = document.querySelector('#save-college');
let shortlist = new Set();
try { const stored = JSON.parse(localStorage.getItem('cr-shortlist') || '[]'); if (Array.isArray(stored)) shortlist = new Set(stored.filter(id => typeof id === 'string')); } catch {}
function updateSave() { const selected = shortlist.has('geck'); saveButton.setAttribute('aria-pressed', String(selected)); saveButton.textContent = selected ? 'Saved to shortlist' : 'Save college'; }
updateSave();
saveButton.addEventListener('click', () => {
  try { const latest = JSON.parse(localStorage.getItem('cr-shortlist') || '[]'); if (Array.isArray(latest)) shortlist = new Set(latest.filter(id => typeof id === 'string')); } catch {}
  shortlist.has('geck') ? shortlist.delete('geck') : shortlist.add('geck');
  try { localStorage.setItem('cr-shortlist', JSON.stringify([...shortlist])); document.querySelector('#save-status').textContent = shortlist.has('geck') ? 'College saved on this browser.' : 'College removed from shortlist.'; }
  catch { document.querySelector('#save-status').textContent = 'Browser storage unavailable. Your selection will last only on this page.'; }
  updateSave();
});
const photoDialog = document.querySelector('#photo-dialog');
document.querySelector('#view-photo').addEventListener('click', () => photoDialog.showModal());
document.querySelector('#close-photo').addEventListener('click', () => photoDialog.close());
photoDialog.addEventListener('click', event => { if (event.target === photoDialog) { const r = photoDialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) photoDialog.close(); } });
const sectionLinks = [...document.querySelectorAll('.section-nav a')];
const sections = [...document.querySelectorAll('.profile-section')];
let scheduled = false;
function updateSection() {
  const current = [...sections].reverse().find(section => section.getBoundingClientRect().top <= 150) || sections[0];
  sectionLinks.forEach(link => { if (link.hash === `#${current.id}`) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current'); });
  scheduled = false;
}
window.addEventListener('scroll', () => { if (!scheduled) { scheduled = true; requestAnimationFrame(updateSection); } }, { passive: true });
updateSection();
