// Placeholder for your Firebase configuration
// IMPORTANT: Replace with your actual Firebase project configuration
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com", // Required for Auth
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Initialize Firebase
if (typeof firebase !== 'undefined') {
    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();
    const auth = firebase.auth(); // Initialize Auth service

    // Get references to elements
    const donationForm = document.getElementById('donationForm');
    const confirmationMessage = document.getElementById('confirmationMessage');
    const errorMessage = document.getElementById('errorMessage');
    const testimonialsContainer = document.getElementById('testimonialsContainer');

    // Elements for story submission (now conditionally displayed)
    const storyForm = document.getElementById('storyForm');
    const storyConfirmationMessage = document.getElementById('storyConfirmationMessage');
    const storyErrorMessage = document.getElementById('storyErrorMessage');
    const storyRestrictedMessage = document.getElementById('storyRestrictedMessage');
    const loginRedirectLink = document.getElementById('loginRedirect'); // For the link inside storyRestrictedMessage
    const storyCommentTextarea = document.getElementById('storyComment'); // Reference the textarea for TinyMCE

    // Elements for registration and authentication
    const registrationForm = document.getElementById('registrationForm');
    const registrationConfirmationMessage = document.getElementById('registrationConfirmationMessage');
    const registrationErrorMessage = document.getElementById('registrationErrorMessage');
    
    const loginStatusDiv = document.getElementById('loginStatus');
    const logoutBtn = document.getElementById('logoutBtn');
    const googleSignInBtn = document.getElementById('googleSignInBtn');
    const facebookSignInBtn = document.getElementById('facebookSignInBtn');
    const phoneSignInBtn = document.getElementById('phoneSignInBtn');
    const phoneVerificationGroup = document.getElementById('phoneVerificationGroup');
    const phoneNumberInput = document.getElementById('phoneNumber');
    const sendOtpBtn = document.getElementById('sendOtpBtn');
    const otpCodeInput = document.getElementById('otpCode');
    const verifyOtpBtn = document.getElementById('verifyOtpBtn');
    const recaptchaContainer = document.getElementById('recaptcha-container');

    // Elements for new Contact Form
    const contactForm = document.getElementById('contactForm');
    const contactConfirmationMessage = document.getElementById('contactConfirmationMessage');
    const contactErrorMessage = document.getElementById('contactErrorMessage');
    
    // For hamburger menu logic
    const hamburgerMenu = document.querySelector('.hamburger-menu');
    const sideNav = document.getElementById('sideNav');
    const closeBtn = document.querySelector('.close-btn');
    const navOverlay = document.getElementById('navOverlay');
    const sideNavLinks = document.querySelectorAll('.side-nav ul li a');
    const loginLink = document.getElementById('loginLink'); // The registration/login link in the side nav

    let confirmationResult; // To store reCAPTCHA verification result for phone auth
    let appVerifier; // To store reCAPTCHA verifier instance

    // --- Initialize TinyMCE for story submission ---
    tinymce.init({
        selector: '#storyComment',
        plugins: 'advlist autolink lists link image charmap print preview anchor searchreplace visualblocks code fullscreen insertdatetime media table paste code help wordcount',
        toolbar: 'undo redo | formatselect | bold italic backcolor | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | removeformat | help',
        content_css: ['style.css'], // Attempt to apply global styles to editor content
        directionality: 'rtl', // Set TinyMCE direction to RTL
        language: 'ar', // Set TinyMCE language to Arabic
        height: 300,
        menubar: false // Hide menu bar for a simpler UI
    });

    // --- Navigation (Hamburger Menu) Functions & Listeners ---
    function toggleMenu() {
        sideNav.classList.toggle('open');
        navOverlay.classList.toggle('open');
    }

    hamburgerMenu.addEventListener('click', toggleMenu);
    closeBtn.addEventListener('click', toggleMenu);
    navOverlay.addEventListener('click', toggleMenu);

    sideNavLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            document.querySelector(targetId).scrollIntoView({
                behavior: 'smooth'
            });
            toggleMenu(); // Close menu after clicking a link
        });
    });

    // Handle click on the "loginRedirect" link within story restricted message
    loginRedirectLink.addEventListener('click', function(e) {
        e.preventDefault();
        document.querySelector('#registration-section').scrollIntoView({
            behavior: 'smooth'
        });
        // Optionally, ensure the side nav is closed or opened as needed
        if (sideNav.classList.contains('open')) {
            toggleMenu();
        }
    });

    // --- Authentication & User Management --- 

    // Helper function to check if user exists and save to Firestore
    async function checkAndSaveUserToFirestore(user, displayName) {
        const userRef = db.collection('users').doc(user.uid);
        const doc = await userRef.get();
        if (!doc.exists) {
            await userRef.set({
                username: displayName || user.email || user.phoneNumber || 'مستخدم جديد',
                email: user.email || null,
                phoneNumber: user.phoneNumber || null,
                registrationDate: firebase.firestore.FieldValue.serverTimestamp(),
                authMethod: user.providerData && user.providerData.length > 0 ? user.providerData[0].providerId : 'password'
            });
            console.log("New user saved to Firestore:", user.uid);
        } else {
            console.log("User already exists in Firestore:", user.uid);
            // Optionally update existing user data like last login time
            await userRef.update({
                lastLogin: firebase.firestore.FieldValue.serverTimestamp()
            });
        }
    }

    // User authentication state observer
    auth.onAuthStateChanged(async (user) => {
        updateLoginStatus(user);
        if (user) {
            // User is signed in
            // Ensure TinyMCE is initialized before trying to show the form
            if (tinymce.get('storyComment')) {
                 storyForm.style.display = 'block';
                 storyRestrictedMessage.style.display = 'none';
            } else {
                // If TinyMCE somehow failed to init, fallback or show error
                console.warn('TinyMCE not initialized, story form might not display correctly.');
                storyForm.style.display = 'block';
                storyRestrictedMessage.style.display = 'none';
            }
        } else {
            // User is signed out
            storyForm.style.display = 'none';
            storyRestrictedMessage.style.display = 'block';
        }
    });

    function updateLoginStatus(user) {
        if (user) {
            let displayName = user.displayName || user.email || user.phoneNumber || 'مستخدم مجهول';
            loginStatusDiv.innerHTML = `<p style="color: var(--accent-gold);">مرحباً، ${displayName}!</p>`;
            logoutBtn.style.display = 'block';
            loginLink.textContent = 'لوحة التحكم'; // Change text of login link in side nav
            loginLink.href = '#registration-section'; // Keep link to registration for now, or redirect to a profile page
        } else {
            loginStatusDiv.innerHTML = '<p style="color: var(--secondary-white);">لم يتم تسجيل الدخول.</p>';
            logoutBtn.style.display = 'none';
            loginLink.textContent = 'التسجيل/الدخول';
            loginLink.href = '#registration-section';
        }
    }

    logoutBtn.addEventListener('click', async () => {
        try {
            await auth.signOut();
            loginStatusDiv.innerHTML = '<p style="color: green;">تم تسجيل الخروج بنجاح.</p>';
            // Reset phone auth UI components
            phoneVerificationGroup.style.display = 'none';
            phoneNumberInput.value = '';
            otpCodeInput.value = '';
            otpCodeInput.style.display = 'none';
            verifyOtpBtn.style.display = 'none';
            sendOtpBtn.style.display = 'block'; // Make send button visible again
            if (appVerifier) {
                appVerifier.clear(); // Clear reCAPTCHA
                recaptchaContainer.innerHTML = '';
                appVerifier = null;
            }
        } catch (error) {
            console.error("Error during logout:", error);
            loginStatusDiv.innerHTML = `<p style="color: red;">خطأ في تسجيل الخروج: ${error.message}</p>`;
        }
    });

    // Email/Password Registration
    registrationForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPassword').value;
        const username = document.getElementById('regUsername').value;

        try {
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            // Optionally update user profile with username
            await user.updateProfile({ displayName: username });

            await checkAndSaveUserToFirestore(user, username);

            registrationConfirmationMessage.style.display = 'block';
            registrationErrorMessage.style.display = 'none';
            registrationForm.reset();
            updateLoginStatus(user);
        } catch (error) {
            console.error("Error during email/password registration:", error);
            registrationErrorMessage.style.display = 'block';
            registrationConfirmationMessage.style.display = 'none';
            registrationErrorMessage.querySelector('p').textContent = `خطأ في التسجيل: ${error.message}`;
        }
    });

    // Google Sign-In
    googleSignInBtn.addEventListener('click', async () => {
        loginStatusDiv.innerHTML = '<p style="color: yellow;">جارٍ تسجيل الدخول بواسطة جوجل...</p>';
        googleSignInBtn.disabled = true;
        facebookSignInBtn.disabled = true;
        phoneSignInBtn.disabled = true;
        const provider = new firebase.auth.GoogleAuthProvider();
        try {
            const userCredential = await auth.signInWithPopup(provider);
            const user = userCredential.user;
            await checkAndSaveUserToFirestore(user, user.displayName);
            updateLoginStatus(user);
        } catch (error) {
            console.error("Error during Google sign-in:", error);
            loginStatusDiv.innerHTML = `<p style="color: red;">خطأ في تسجيل الدخول بجوجل: ${error.message}</p>`;
        } finally {
            googleSignInBtn.disabled = false;
            facebookSignInBtn.disabled = false;
            phoneSignInBtn.disabled = false;
        }
    });

    // Facebook Sign-In
    facebookSignInBtn.addEventListener('click', async () => {
        loginStatusDiv.innerHTML = '<p style="color: yellow;">جارٍ تسجيل الدخول بواسطة فيسبوك...</p>';
        googleSignInBtn.disabled = true;
        facebookSignInBtn.disabled = true;
        phoneSignInBtn.disabled = true;
        const provider = new firebase.auth.FacebookAuthProvider();
        try {
            const userCredential = await auth.signInWithPopup(provider);
            const user = userCredential.user;
            await checkAndSaveUserToFirestore(user, user.displayName);
            updateLoginStatus(user);
        } catch (error) {
            console.error("Error during Facebook sign-in:", error);
            loginStatusDiv.innerHTML = `<p style="color: red;">خطأ في تسجيل الدخول بفيسبوك: ${error.message}</p>`;
        } finally {
            googleSignInBtn.disabled = false;
            facebookSignInBtn.disabled = false;
            phoneSignInBtn.disabled = false;
        }
    });

    // Phone Sign-In (with reCAPTCHA)
    phoneSignInBtn.addEventListener('click', () => {
        phoneVerificationGroup.style.display = 'flex'; // Show phone input fields
        loginStatusDiv.innerHTML = ''; // Clear previous status

        // Initialize reCAPTCHA if not already done
        if (!appVerifier) {
            window.recaptchaVerifier = new firebase.auth.RecaptchaVerifier(recaptchaContainer, {
                'size': 'normal', // 'normal' or 'invisible'
                'callback': (response) => {
                    console.log('reCAPTCHA verified!');
                    sendOtpBtn.disabled = false; // Enable send OTP button after reCAPTCHA is solved
                },
                'expired-callback': () => {
                    console.log('reCAPTCHA expired.');
                    sendOtpBtn.disabled = true;
                    recaptchaContainer.innerHTML = '';
                    appVerifier = null;
                }
            });
            appVerifier = window.recaptchaVerifier;
            appVerifier.render().then(function(widgetId) {
                console.log('reCAPTCHA rendered with ID:', widgetId);
                sendOtpBtn.disabled = true; // Disable send button until reCAPTCHA is solved
            });
        } else {
            console.log('reCAPTCHA already rendered.');
        }
    });

    sendOtpBtn.addEventListener('click', async () => {
        const phoneNumber = phoneNumberInput.value;
        if (!phoneNumber) {
            loginStatusDiv.innerHTML = '<p style="color: red;">الرجاء إدخال رقم الهاتف.</p>';
            return;
        }
        
        const phoneRegex = /^\+213[0-9]{9}$/; // Example: +213555123456
        if (!phoneRegex.test(phoneNumber)) {
            loginStatusDiv.innerHTML = '<p style="color: red;">الرجاء إدخال رقم هاتف جزائري صحيح (مثال: +213555123456).</p>';
            return;
        }

        loginStatusDiv.innerHTML = '<p style="color: yellow;">جارٍ إرسال رمز التحقق...</p>';
        sendOtpBtn.disabled = true; // Disable to prevent multiple clicks
        try {
            // Ensure reCAPTCHA is explicitly verified or invisible for this call
            confirmationResult = await auth.signInWithPhoneNumber(phoneNumber, appVerifier);
            loginStatusDiv.innerHTML = '<p style="color: green;">تم إرسال رمز التحقق إلى رقمك. يرجى إدخاله أدناه.</p>';
            sendOtpBtn.style.display = 'none'; // Hide send button
            otpCodeInput.style.display = 'block'; // Show OTP input
            verifyOtpBtn.style.display = 'block'; // Show verify button
        } catch (error) {
            console.error("Error during OTP sending:", error);
            loginStatusDiv.innerHTML = `<p style="color: red;">خطأ في إرسال رمز التحقق: ${error.message}</p>`;
            sendOtpBtn.disabled = false; // Re-enable on error
        }
    });

    verifyOtpBtn.addEventListener('click', async () => {
        const otpCode = otpCodeInput.value;
        if (!otpCode) {
            loginStatusDiv.innerHTML = '<p style="color: red;">الرجاء إدخال رمز التحقق.</p>';
            return;
        }

        loginStatusDiv.innerHTML = '<p style="color: yellow;">جارٍ التحقق من الرمز...</p>';
        verifyOtpBtn.disabled = true; // Disable to prevent multiple clicks
        try {
            const userCredential = await confirmationResult.confirm(otpCode);
            const user = userCredential.user;
            await checkAndSaveUserToFirestore(user, user.phoneNumber); // Use phone number as display name placeholder
            updateLoginStatus(user);
            
            // Reset UI for phone verification
            phoneVerificationGroup.style.display = 'none';
            phoneNumberInput.value = '';
            otpCodeInput.value = '';
            otpCodeInput.style.display = 'none';
            verifyOtpBtn.style.display = 'none';
            sendOtpBtn.style.display = 'block'; // Make send button visible again
            if (appVerifier) {
                appVerifier.clear(); // Clear reCAPTCHA after successful auth
                recaptchaContainer.innerHTML = '';
                appVerifier = null;
            }

        } catch (error) {
            console.error("Error during OTP verification:", error);
            loginStatusDiv.innerHTML = `<p style="color: red;">خطأ في التحقق من الرمز: ${error.message}</p>`;
        } finally {
            verifyOtpBtn.disabled = false; // Re-enable on error
        }
    });

    // --- Donation Form Submission ---
    donationForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const donorName = document.getElementById('donorName').value;
        const itemType = document.getElementById('itemType').value;
        const description = document.getElementById('description').value;
        const pickupLocation = document.getElementById('pickupLocation').value;
        // For itemImage, Firebase Storage integration would be needed.
        // For now, we'll proceed without image upload.

        try {
            await db.collection('donations').add({
                donorName,
                itemType,
                description,
                pickupLocation,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });

            confirmationMessage.style.display = 'block';
            errorMessage.style.display = 'none';
            donationForm.reset();
            // Clear any previous error messages
            errorMessage.querySelector('p').textContent = 'عذرًا، حدث خطأ أثناء إرسال تبرعك. يرجى المحاولة مرة أخرى.';
        } catch (error) {
            console.error("Error adding donation:", error);
            errorMessage.style.display = 'block';
            confirmationMessage.style.display = 'none';
            errorMessage.querySelector('p').textContent = `عذرًا، حدث خطأ أثناء إرسال تبرعك: ${error.message}`;
        }
    });

    // --- Story Submission ---
    storyForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const storyDonorName = document.getElementById('storyDonorName').value;
        const storyLocation = document.getElementById('storyLocation').value;
        const storyTitle = document.getElementById('storyTitle').value;
        // Get content from TinyMCE editor instead of raw textarea
        const storyComment = tinymce.get('storyComment').getContent(); 
        const currentUser = auth.currentUser;

        if (!currentUser) {
            storyErrorMessage.style.display = 'block';
            storyErrorMessage.querySelector('p').textContent = 'يجب تسجيل الدخول لمشاركة قصتك.';
            storyConfirmationMessage.style.display = 'none';
            return;
        }

        try {
            await db.collection('stories').add({
                userId: currentUser.uid,
                donorName: storyDonorName || currentUser.displayName || currentUser.email || 'مجهول',
                location: storyLocation,
                title: storyTitle,
                comment: storyComment,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });

            storyConfirmationMessage.style.display = 'block';
            storyErrorMessage.style.display = 'none';
            // Reset TinyMCE editor content
            tinymce.get('storyComment').setContent(''); 
            storyForm.reset(); // This will clear other form fields, but not TinyMCE content directly
            // Clear any previous error messages
            storyErrorMessage.querySelector('p').textContent = 'عذرًا، حدث خطأ أثناء نشر قصتك. يرجى المحاولة مرة أخرى.';
            await fetchAndDisplayTestimonials(); // Refresh testimonials after new story submission
        } catch (error) {
            console.error("Error adding story:", error);
            storyErrorMessage.style.display = 'block';
            storyConfirmationMessage.style.display = 'none';
            storyErrorMessage.querySelector('p').textContent = `عذرًا، حدث خطأ أثناء نشر قصتك: ${error.message}`;
        }
    });

    // --- Testimonials Display ---
    async function fetchAndDisplayTestimonials() {
        testimonialsContainer.innerHTML = ''; // Clear existing testimonials
        try {
            const snapshot = await db.collection('stories').orderBy('timestamp', 'desc').get();
            if (snapshot.empty) {
                testimonialsContainer.innerHTML = '<p style="text-align: center; color: var(--text-light);">لا توجد قصص بعد. كن أول من يشارك قصته!</p>';
                return;
            }

            snapshot.forEach(doc => {
                const storyData = doc.data();
                const testimonialCard = document.createElement('div');
                testimonialCard.classList.add('testimonial-card');
                // Use innerHTML to render HTML content from TinyMCE
                testimonialCard.innerHTML = `
                    <h3>"${storyData.title}"</h3>
                    <p>${storyData.comment}</p>
                    <span class="donor-name">- ${storyData.donorName}, ${storyData.location || 'الجزائر'}</span>
                `;
                testimonialsContainer.appendChild(testimonialCard);
            });
        } catch (error) {
            console.error("Error fetching testimonials:", error);
            testimonialsContainer.innerHTML = `<p style="color: red; text-align: center;">خطأ في تحميل القصص: ${error.message}</p>`;
        }
    }

    // Call this on page load to display existing testimonials
    fetchAndDisplayTestimonials();

    // --- Contact Form Submission ---
    if (contactForm) { // Check if element exists
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const contactName = document.getElementById('contactName').value;
            const contactEmail = document.getElementById('contactEmail').value;
            const contactMessage = document.getElementById('contactMessage').value;

            try {
                // Save contact message to Firestore
                await db.collection('contactMessages').add({
                    name: contactName,
                    email: contactEmail,
                    message: contactMessage,
                    timestamp: firebase.firestore.FieldValue.serverTimestamp()
                });

                contactConfirmationMessage.style.display = 'block';
                contactErrorMessage.style.display = 'none';
                contactForm.reset();
            } catch (error) {
                console.error("Error sending contact message:", error);
                contactErrorMessage.style.display = 'block';
                contactConfirmationMessage.style.display = 'none';
                contactErrorMessage.querySelector('p').textContent = `عذرًا، حدث خطأ أثناء إرسال رسالتك: ${error.message}`;
            }
        });
    }

} else {
    console.error("Firebase SDK not loaded. Please check your script imports in index.html.");
}