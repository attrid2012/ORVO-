const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");

const loginTab = document.getElementById("loginTab");
const signupTab = document.getElementById("signupTab");

const message = document.getElementById("message");

const container = document.querySelector(".container");
const successScreen = document.getElementById("successScreen");

const welcomeText = document.getElementById("welcomeText");

function showMessage(text, type = "info") {
    message.textContent = text;

    const colors = {
        info: "#77d9ff",
        error: "#ff7777",
        success: "#70e6a3"
    };

    message.style.color = colors[type] || colors.info;
}

function switchTab(mode) {
    message.textContent = "";

    if (mode === "login") {
        loginForm.classList.remove("hidden");
        signupForm.classList.add("hidden");

        loginTab.classList.add("active");
        signupTab.classList.remove("active");
    } else {
        signupForm.classList.remove("hidden");
        loginForm.classList.add("hidden");

        signupTab.classList.add("active");
        loginTab.classList.remove("active");
    }
}

loginTab.addEventListener("click", () => switchTab("login"));
signupTab.addEventListener("click", () => switchTab("signup"));

// Show / hide password

document.querySelectorAll(".show-password").forEach(button => {
    button.addEventListener("click", () => {
        const input = document.getElementById(button.dataset.target);

        if (input.type === "password") {
            input.type = "text";
            button.textContent = "Hide";
        } else {
            input.type = "password";
            button.textContent = "Show";
        }
    });
});

// Display authenticated screen

async function showAuthenticatedScreen(user) {
    let fullName = user.user_metadata?.full_name || "ORVO User";

    // Save or update the user's profile.

    const { error } = await supabaseClient
        .from("profiles")
        .upsert({
            id: user.id,
            full_name: fullName,
            email: user.email
        });

    if (error) {
        console.error("Profile error:", error.message);
    }

    container.classList.add("hidden");
    successScreen.classList.remove("hidden");

    welcomeText.textContent = `Welcome, ${fullName}. Your ORVO account is active.`;
}

// LOGIN

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = loginForm.querySelector(".main-button");

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    button.disabled = true;
    button.textContent = "Signing in...";

    try {
        const { data, error } = await supabaseClient.auth
            .signInWithPassword({
                email,
                password
            });

        if (error) throw error;

        await showAuthenticatedScreen(data.user);

    } catch (error) {
        showMessage(error.message, "error");
    } finally {
        button.disabled = false;
        button.textContent = "Login to ORVO →";
    }
});

// SIGN UP

signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = signupForm.querySelector(".main-button");

    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();

    const password = document.getElementById("signupPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (!fullName) {
        showMessage("Please enter your full name.", "error");
        return;
    }

    if (password.length < 8) {
        showMessage("Password must contain at least 8 characters.", "error");
        return;
    }

    if (password !== confirmPassword) {
        showMessage("Passwords do not match.", "error");
        return;
    }

    button.disabled = true;
    button.textContent = "Creating account...";

    try {
        const { data, error } = await supabaseClient.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: fullName
                },
                emailRedirectTo: window.location.origin
            }
        });

        if (error) throw error;

        if (data.session && data.user) {
            await showAuthenticatedScreen(data.user);
        } else {
            showMessage(
                "Account created! Please check your email and confirm your account before logging in.",
                "success"
            );

            switchTab("login");
        }

    } catch (error) {
        showMessage(error.message, "error");
    } finally {
        button.disabled = false;
        button.textContent = "Create ORVO Account →";
    }
});

// FORGOT PASSWORD

document.getElementById("forgotPassword").addEventListener("click", async () => {
    const email = document.getElementById("loginEmail").value.trim();

    if (!email) {
        showMessage("Enter your email address first.", "error");
        return;
    }

    try {
        const { error } = await supabaseClient.auth.resetPasswordForEmail(
            email,
            {
                redirectTo: window.location.origin
            }
        );

        if (error) throw error;

        showMessage("Password reset instructions have been sent to your email.", "success");

    } catch (error) {
        showMessage(error.message, "error");
    }
});

// CHECK EXISTING SESSION

async function checkSession() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        console.error(error.message);
        return;
    }

    if (data.session) {
        await showAuthenticatedScreen(data.session.user);
    }
}

// LOGOUT

document.getElementById("logoutButton").addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    successScreen.classList.add("hidden");
    container.classList.remove("hidden");

    loginForm.reset();
    signupForm.reset();

    switchTab("login");
});

// CONTINUE BUTTON

document.getElementById("continueButton").addEventListener("click", () => {
    alert("ORVO business dashboard will be connected in the next development stage.");
});

// Listen for authentication changes

supabaseClient.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
        successScreen.classList.add("hidden");
        container.classList.remove("hidden");
    }
});

checkSession();
