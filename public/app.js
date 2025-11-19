// Login -> Dashboard SPA. Demo only: uses localStorage for users and registrations.

(() => {
  // sample data: courses
  const sampleCourses = [
    { id:1, code:'CS101', title:'Introduction to Computer Science', instructor:'Dr. Smith', credits:3 },
    { id:2, code:'MATH201', title:'Calculus I', instructor:'Prof. Johnson', credits:4 },
    { id:3, code:'ENG101', title:'Academic Writing', instructor:'Dr. Williams', credits:3 },
    { id:4, code:'PHYS202', title:'University Physics', instructor:'Prof. Brown', credits:4 }
  ];

  // Elements - auth
  const authView = document.getElementById('authView'); // wrapper displayed until login
  const loginCard = document.getElementById('loginCard');
  const registerCard = document.getElementById('registerCard');
  const loginForm = document.getElementById('loginForm');
  const loginEmail = document.getElementById('loginEmail');
  const loginPassword = document.getElementById('loginPassword');
  const showRegisterBtn = document.getElementById('showRegister');

  const registerForm = document.getElementById('registerForm');
  const regName = document.getElementById('regName');
  const regEmail = document.getElementById('regEmail');
  const regPassword = document.getElementById('regPassword');
  const regConfirm = document.getElementById('regConfirm');
  const cancelRegister = document.getElementById('cancelRegister');

  // Dashboard
  const dashboardView = document.getElementById('dashboardView');
  const sideUserEmail = document.getElementById('sideUserEmail');
  const logoutBtn = document.getElementById('logoutBtn');
  const displayNameEl = document.getElementById('displayName');
  const statRegistered = document.getElementById('statRegistered');
  const statCredits = document.getElementById('statCredits');
  const statProgress = document.getElementById('statProgress');
  const coursesTable = document.querySelector('#coursesTable tbody');
  const coursesTable2 = document.querySelector('#coursesTable2 tbody');

  const navItems = document.querySelectorAll('nav ul li');
  const viewSections = document.querySelectorAll('.view-section');

  const btnNewStudent = document.getElementById('btnNewStudent');
  const studentForm = document.getElementById('studentForm');
  const cancelStudent = document.getElementById('cancelStudent');

  const profileForm = document.getElementById('profileForm');

  const toasts = document.getElementById('toasts');

  // state (stored in localStorage)
  let users = JSON.parse(localStorage.getItem('uni_users') || '{}'); // email -> {name, password}
  let currentUser = localStorage.getItem('uni_current') || null;
  let courses = JSON.parse(localStorage.getItem('uni_courses') || 'null') || sampleCourses;
  let registered = JSON.parse(localStorage.getItem('uni_registered') || '{}'); // email -> [courseIds]

  // helpers
  function saveState(){
    localStorage.setItem('uni_users', JSON.stringify(users));
    localStorage.setItem('uni_courses', JSON.stringify(courses));
    localStorage.setItem('uni_registered', JSON.stringify(registered));
  }
  function showToast(msg, t=2200){
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    toasts.appendChild(el);
    setTimeout(()=> { try{ toasts.removeChild(el); } catch(e){} }, t);
  }

  function showAuth(showRegister = false){
    // show login or register card
    loginCard.classList.toggle('hidden', showRegister);
    registerCard.classList.toggle('hidden', !showRegister);
    dashboardView.classList.add('hidden');
    authView.classList.remove('hidden');
  }

  function showDashboard(){
    authView.classList.add('hidden');
    dashboardView.classList.remove('hidden');
    updateDashboardUI();
  }

  // login & register flows
  loginForm.addEventListener('submit', e => {
    e.preventDefault();
    const email = loginEmail.value.trim().toLowerCase();
    const pwd = loginPassword.value;
    if(!email || !pwd){ showToast('Enter both fields'); return; }
    if(!users[email]){ showToast('No account found. Create an account.'); return; }
    if(users[email].password !== pwd){ showToast('Incorrect password'); return; }
    currentUser = email;
    localStorage.setItem('uni_current', currentUser);
    showToast('Signed in');
    showDashboard();
  });

  showRegisterBtn.addEventListener('click', () => showAuth(true));
  cancelRegister.addEventListener('click', () => showAuth(false));

  registerForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = regName.value.trim();
    const email = regEmail.value.trim().toLowerCase();
    const pwd = regPassword.value;
    const conf = regConfirm.value;
    if(!name || !email || !pwd){ showToast('Fill all required fields'); return; }
    if(pwd !== conf){ showToast('Passwords do not match'); return; }
    if(users[email]){ showToast('Account exists. Please login.'); return; }
    users[email] = { name, password: pwd };
    saveState();
    currentUser = email;
    localStorage.setItem('uni_current', currentUser);
    showToast('Account created and signed in');
    showDashboard();
  });

  logoutBtn.addEventListener('click', () => {
    currentUser = null;
    localStorage.removeItem('uni_current');
    showAuth(false);
    showToast('Signed out');
  });

  // Dashboard: render courses and stats
  function renderCourses(){
    coursesTable.innerHTML = '';
    coursesTable2.innerHTML = '';
    const myRegs = new Set(registered[currentUser] || []);
    courses.forEach(c => {
      // table 1 row
      const tr = document.createElement('tr');
      const action = myRegs.has(c.id) ? `<button class="btn outline" data-id="${c.id}" data-action="unreg">Unregister</button>` : `<button class="btn primary" data-id="${c.id}" data-action="reg">Register</button>`;
      tr.innerHTML = `<td>${c.code}</td><td>${c.title}</td><td>${c.instructor || '-'}</td><td>${c.credits}</td><td>${action}</td>`;
      coursesTable.appendChild(tr);

      // table 2 row
      const tr2 = tr.cloneNode(true);
      coursesTable2.appendChild(tr2);
    });

    // attach listeners
    document.querySelectorAll('button[data-action]').forEach(btn => {
      btn.removeEventListener('click', onCourseAction);
      btn.addEventListener('click', onCourseAction);
    });
  }

  function onCourseAction(e){
    const btn = e.currentTarget;
    const id = Number(btn.dataset.id);
    const action = btn.dataset.action;
    if(action === 'reg') registerCourse(id);
    else unregisterCourse(id);
  }

  function registerCourse(id){
    if(!currentUser){ showToast('Please login first'); return; }
    registered[currentUser] = registered[currentUser] || [];
    if(registered[currentUser].includes(id)){ showToast('Already registered'); return; }
    registered[currentUser].push(id);
    saveState();
    showToast('Registered for course');
    updateDashboardUI();
  }

  function unregisterCourse(id){
    if(!currentUser) return;
    registered[currentUser] = (registered[currentUser] || []).filter(x => x !== id);
    saveState();
    showToast('Unregistered');
    updateDashboardUI();
  }

  function updateDashboardUI(){
    if(!currentUser) return;
    sideUserEmail.textContent = currentUser;
    displayNameEl.textContent = users[currentUser]?.name || currentUser;

    // stats
    const myRegs = registered[currentUser] || [];
    statRegistered.textContent = myRegs.length;
    const totalCredits = myRegs.reduce((s,id) => {
      const c = courses.find(x=>x.id===id); return s + (c? c.credits : 0);
    }, 0);
    statCredits.textContent = totalCredits;
    statProgress.textContent = Math.min(100, Math.round((totalCredits / 20) * 100)) + '%';

    renderCourses();
  }

  // nav switching
  navItems.forEach(li => li.addEventListener('click', () => {
    navItems.forEach(x => x.classList.remove('active'));
    li.classList.add('active');
    const section = li.dataset.section;
    viewSections.forEach(s => s.classList.add('hidden'));
    const el = document.getElementById(section);
    if(el) el.classList.remove('hidden');
    if(section === 'overview') updateDashboardUI();
  }));

  // New student button -> go to registration section
  btnNewStudent.addEventListener('click', () => {
    document.querySelector('nav ul li[data-section="registration"]').click();
  });

  // student registration form (within dashboard)
  studentForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('st_name').value.trim();
    const email = document.getElementById('st_email').value.trim().toLowerCase();
    const phone = document.getElementById('st_phone').value.trim();
    if(!name || !email){ showToast('Name and email required'); return; }
    // create a user record with minimal info and a dummy password
    if(!users[email]) users[email] = { name, password: 'changeme' };
    saveState();
    showToast('Student registered');
    // navigate to profile of student
    document.querySelector('nav ul li[data-section="profile"]').click();
  });

  cancelStudent.addEventListener('click', () => {
    document.querySelector('nav ul li[data-section="overview"]').click();
  });

  // profile save
  profileForm.addEventListener('submit', e => {
    e.preventDefault();
    if(!currentUser) return;
    const name = document.getElementById('pfName').value.trim();
    users[currentUser] = users[currentUser] || {};
    users[currentUser].name = name;
    saveState();
    showToast('Profile updated');
    updateDashboardUI();
  });

  // init app view depending on currentUser
  function init(){
    if(currentUser && users[currentUser]){
      showDashboard();
    } else {
      showAuth(false);
    }
  }

  init();

})();
