# TaskManagement

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Prerequisites

- Node.js and npm
- Angular CLI (or use `npx ng`)

Install dependencies from the project root:

```bash
npm install
```

## Run locally

Start the development server:

```bash
npm start
```

Or use the Angular CLI directly:

```bash
npx ng serve
```

Once the server is running, open `http://localhost:4200/` in your browser. The development server watches files and reloads the application when source files change.

The development server uses `proxy.conf.json` for configured API proxying. Make sure required APIs are available and that the proxy targets match your local environment.

## Environment configuration

Task API endpoints are configured in:

- `src/app/environment.ts`
- `src/app/environment.development.ts`
- `src/app/enviroment.prod.ts`

The production endpoint currently configured is:

```text
https://zszoan60oh.execute-api.us-east-2.amazonaws.com/Prod
```

Review these files before building or deploying to ensure endpoints and authentication settings match the target environment.

## Production build

Create a production build from the project root:

```bash
npm run build
```

Or run the Angular CLI explicitly:

```bash
npx ng build --configuration production
```

The build is generated under:

```text
dist/task-management/browser/
```

Deploy the contents of this directory to your production static host. This repository does not define a hosting provider or deployment upload command. Deploy according to the selected host, such as S3/CloudFront, Azure Static Web Apps, Netlify, Nginx, IIS, or another static web server.

After deployment, verify:

- The application loads at the production URL.
- Unknown browser routes redirect to `index.html` if required.
- The production API endpoint and CORS settings are correct.
- Authentication redirects and callbacks use the production URL.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
