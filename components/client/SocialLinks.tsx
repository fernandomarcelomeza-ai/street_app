import React from 'react';

interface SocialLinksProps {
  instagram?: string;
  facebook?: string;
}

const InstagramIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" strokeWidth="2"></rect>
      <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37zM17.5 6.5h.01" strokeWidth="2"></path>
    </svg>
);

const FacebookIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z" />
    </svg>
);


const SocialLinks: React.FC<SocialLinksProps> = ({ instagram, facebook }) => {
  if (!instagram && !facebook) {
    return null;
  }

  return (
    <div className="flex justify-center items-center gap-6">
      {instagram && (
        <a href={instagram} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-brand-primary transition-colors duration-300" aria-label="Instagram">
          <InstagramIcon />
        </a>
      )}
      {facebook && (
        <a href={facebook} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-brand-primary transition-colors duration-300" aria-label="Facebook">
          <FacebookIcon />
        </a>
      )}
    </div>
  );
};

export default SocialLinks;