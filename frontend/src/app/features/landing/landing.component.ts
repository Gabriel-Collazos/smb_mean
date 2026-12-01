import { Component, AfterViewInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

declare const lucide: any;

interface Frase {
  text: string;
  author: string;
}

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css'
})
export class LandingComponent implements AfterViewInit, OnDestroy {
  readonly mobileMenuOpen = signal<boolean>(false);

  readonly quotes: Frase[] = [
    { text: '"La lectura es a la mente lo que el ejercicio es al cuerpo."', author: '~ Joseph Addison' },
    { text: '"Trata al cuerpo con rigor para que no desobedezca a la mente."', author: '~ Séneca' },
    { text: '"No te detengas cuando estés cansado, detente cuando hayas terminado."', author: '~ David Goggins' },
    { text: '"La disciplina es elegir entre lo que quieres ahora y lo que más quieres."', author: '~ Abraham Lincoln' },
    { text: '"Somos lo que hacemos de forma repetida. La excelencia, entonces, no es un acto, sino un hábito."', author: '~ Aristóteles' },
    { text: '"Tienes poder sobre tu mente, no sobre los acontecimientos externos. Date cuenta de esto y encontrarás la fuerza."', author: '~ Marco Aurelio' },
    { text: '"La disciplina es hacer lo que odias hacer, pero hacerlo como si lo amaras."', author: '~ Mike Tyson' },
    { text: '"Qué desgracia es envejecer sin haber visto nunca la belleza y la fuerza de las que tu cuerpo es capaz."', author: '~ Sócrates' }
  ];

  readonly currentQuoteText = signal<string>('');
  readonly currentQuoteAuthor = signal<string>('');
  readonly isAuthorVisible = signal<boolean>(false);
  readonly isTyping = signal<boolean>(false);
  readonly isReading = signal<boolean>(false);

  private quoteIndex = 0;
  private charIndex = 0;
  private isDeleting = false;
  private isPaused = false;
  private isHovered = false;
  private isTabHidden = false;
  private isPhilosophyOffscreen = false;
  private typeTimeout: any = null;
  private scrollObserver?: IntersectionObserver;
  private philosophyObserver?: IntersectionObserver;
  private onVisibilityChange?: () => void;

  private readonly TYPE_SPEED = 35;
  private readonly DELETE_SPEED = 18;
  private readonly HOLD_TIME = 6000;

  ngAfterViewInit(): void {
    this.refreshIcons();
    this.initScrollObserver();
    this.initVisibilityListener();
    this.step();
  }

  ngOnDestroy(): void {
    if (this.typeTimeout) {
      clearTimeout(this.typeTimeout);
    }
    if (this.scrollObserver) {
      this.scrollObserver.disconnect();
    }
    if (this.philosophyObserver) {
      this.philosophyObserver.disconnect();
    }
    if (this.onVisibilityChange && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
    setTimeout(() => this.refreshIcons(), 50);
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onPhilosophyMouseEnter(): void {
    this.isHovered = true;
    this.pause();
  }

  onPhilosophyMouseLeave(): void {
    this.isHovered = false;
    this.resume();
  }

  private pause(): void {
    this.isPaused = true;
    if (this.typeTimeout) {
      clearTimeout(this.typeTimeout);
    }
  }

  private resume(): void {
    if (this.isHovered || this.isTabHidden || this.isPhilosophyOffscreen) return;
    if (!this.isPaused) return;

    this.isPaused = false;
    if (this.typeTimeout) clearTimeout(this.typeTimeout);
    this.typeTimeout = setTimeout(() => this.step(), 60);
  }

  private initVisibilityListener(): void {
    if (typeof document === 'undefined') return;

    this.onVisibilityChange = () => {
      if (document.hidden) {
        this.isTabHidden = true;
        this.pause();
      } else {
        this.isTabHidden = false;
        this.resume();
      }
    };
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  private initScrollObserver(): void {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal-on-scroll, .reveal-stagger').forEach((el) => {
        el.classList.add('is-visible');
      });
      return;
    }

    this.scrollObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          this.scrollObserver?.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.1,
      rootMargin: '0px 0px -20px 0px'
    });

    document.querySelectorAll('.reveal-on-scroll, .reveal-stagger').forEach((el) => {
      this.scrollObserver?.observe(el);
    });

    const philosophyEl = document.querySelector('.filosofia-section');
    if (philosophyEl) {
      this.philosophyObserver = new IntersectionObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        this.isPhilosophyOffscreen = !entry.isIntersecting;
        if (this.isPhilosophyOffscreen) {
          this.pause();
        } else {
          this.resume();
        }
      });
      this.philosophyObserver.observe(philosophyEl);
    }
  }

  private step(): void {
    if (this.typeTimeout) clearTimeout(this.typeTimeout);
    if (this.isPaused) return;

    const currentQuote = this.quotes[this.quoteIndex];
    const fullText = currentQuote.text;

    if (!this.isDeleting) {
      this.isReading.set(false);
      this.isTyping.set(true);
      this.charIndex++;
      this.currentQuoteText.set(fullText.slice(0, this.charIndex));

      if (this.charIndex >= fullText.length) {
        this.isTyping.set(false);
        this.isReading.set(true);
        this.currentQuoteAuthor.set(currentQuote.author);
        this.isAuthorVisible.set(true);

        this.isDeleting = true;
        this.typeTimeout = setTimeout(() => this.step(), this.HOLD_TIME);
      } else {
        this.typeTimeout = setTimeout(() => this.step(), this.TYPE_SPEED);
      }
    } else {
      this.isReading.set(false);
      this.isTyping.set(true);

      if (this.isAuthorVisible()) {
        this.isAuthorVisible.set(false);
      }

      this.charIndex--;
      this.currentQuoteText.set(fullText.slice(0, this.charIndex));

      if (this.charIndex <= 0) {
        this.isDeleting = false;
        this.isTyping.set(false);
        this.quoteIndex = (this.quoteIndex + 1) % this.quotes.length;
        this.typeTimeout = setTimeout(() => this.step(), 300);
      } else {
        this.typeTimeout = setTimeout(() => this.step(), this.DELETE_SPEED);
      }
    }
  }

  private refreshIcons(): void {
    if (typeof lucide !== 'undefined' && lucide.createIcons) {
      lucide.createIcons();
    }
  }
}
