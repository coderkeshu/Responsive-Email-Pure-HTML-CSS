// Initialize GSAP
gsap.registerPlugin(ScrollTrigger);

// Global Animations
document.addEventListener("DOMContentLoaded", () => {

    // Navbar Animation
    gsap.from(".navbar", {
        y: -100,
        duration: 1,
        ease: "power4.out",
        delay: 0.5
    });

    // Reveal Text Animation
    const revealElements = document.querySelectorAll(".reveal-text");
    revealElements.forEach((element, index) => {
        gsap.to(element, {
            opacity: 1,
            y: 0,
            duration: 1,
            ease: "power3.out",
            delay: 0.2 * index + 0.5 // Stagger effect
        });
    });

    // Fade Up Animation for sections on scroll
    const fadeUpElements = document.querySelectorAll("section");
    fadeUpElements.forEach(section => {
        gsap.fromTo(section,
            { opacity: 0, y: 50 },
            {
                opacity: 1,
                y: 0,
                duration: 1,
                scrollTrigger: {
                    trigger: section,
                    start: "top 80%",
                    toggleActions: "play none none reverse"
                }
            }
        );
    });
});
