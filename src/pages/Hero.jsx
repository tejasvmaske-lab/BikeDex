import LiquidEther from "../components/LiquidEther/LiquidEther.jsx";
import TextType from "../components/TextType/TextType.jsx";
import "./Hero.css";

function Hero() {
    return (
        <section className="hero">
            <div className="hero-bg" aria-hidden="true">
                <div className="hero-ambient-glow" />
                <LiquidEther
                    colors={['#5227FF', '#FF9FFC', '#B497CF']}
                    mouseForce={24}
                    cursorSize={110}
                    isViscous
                    viscous={30}
                    iterationsViscous={32}
                    iterationsPoisson={32}
                    resolution={0.5}
                    isBounce={false}
                    autoDemo
                    autoSpeed={0.65}
                    autoIntensity={2.6}
                    takeoverDuration={0.25}
                    autoResumeDelay={1200}
                    autoRampDuration={0.35}
                    color0="#5227FF"
                    color1="#FF9FFC"
                    color2="#B497CF"
                />
            </div>

            <div className="hero-content">
                <h1>Find Your Perfect</h1>
                <div className="hero-typing">
                    <TextType
                        text={["Sport Bike", "Cruiser",
                            "Commuter", "Street Bike",
                            "Cafe Racer", "Scrambler",
                            "Adventure", "Tourer"]}
                        typingSpeed={75}
                        pauseDuration={1500}
                        showCursor
                        cursorCharacter="|"
                        deletingSpeed={50}
                    />
                </div>
                <div className="description">
                    <h2>
                        Discover bikes that fit your body, budget, and riding
                    </h2>
                    <h2>
                        style not just the bikes everyone else recommends.
                    </h2>
                </div>
            </div>
        </section>
    );
}

export default Hero;
