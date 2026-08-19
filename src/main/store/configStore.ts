import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import { LaravelProject, AppSettings } from '../../types';

interface ConfigData {
  projects: LaravelProject[];
  settings: AppSettings;
}

export class ConfigStore {
  private configPath: string;
  private data: ConfigData;

  constructor() {
    const userDataPath = app ? app.getPath('userData') : path.join(process.env.APPDATA || '.', 'LaraRunner');
    if (!fs.existsSync(userDataPath)) {
      try {
        fs.mkdirSync(userDataPath, { recursive: true });
      } catch (err) {
        console.error('Failed to create userData path:', err);
      }
    }
    this.configPath = path.join(userDataPath, 'config.json');
    this.data = this.load();
  }

  private load(): ConfigData {
    const defaultSettings: AppSettings = {
      laragonPath: fs.existsSync('D:\\laragon') ? 'D:\\laragon' : 'C:\\laragon',
      customPhpPaths: [],
      defaultPortRangeStart: 8000,
      autoScanOnStartup: false,
      startMinimized: false,
      theme: 'dark',
      maxLogLines: 1000,
    };

    if (fs.existsSync(this.configPath)) {
      try {
        const raw = fs.readFileSync(this.configPath, 'utf8');
        const parsed = JSON.parse(raw);
        return {
          projects: Array.isArray(parsed.projects) ? parsed.projects : [],
          settings: { ...defaultSettings, ...(parsed.settings || {}) },
        };
      } catch (err) {
        console.error('Error loading config file, resetting to default:', err);
      }
    }

    const initialData: ConfigData = {
      projects: [],
      settings: defaultSettings,
    };
    this.saveData(initialData);
    return initialData;
  }

  private saveData(data: ConfigData): void {
    try {
      fs.writeFileSync(this.configPath, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
      console.error('Error saving config file:', err);
    }
  }

  public getProjects(): LaravelProject[] {
    return this.data.projects;
  }

  public getProject(id: string): LaravelProject | undefined {
    return this.data.projects.find((p) => p.id === id);
  }

  public saveProjects(projects: LaravelProject[]): void {
    this.data.projects = projects;
    this.saveData(this.data);
  }

  public addProject(project: LaravelProject): void {
    const existingIndex = this.data.projects.findIndex((p) => p.id === project.id);
    if (existingIndex >= 0) {
      this.data.projects[existingIndex] = project;
    } else {
      this.data.projects.push(project);
    }
    this.saveData(this.data);
  }

  public updateProject(id: string, updates: Partial<LaravelProject>): LaravelProject | null {
    const index = this.data.projects.findIndex((p) => p.id === id);
    if (index >= 0) {
      this.data.projects[index] = { ...this.data.projects[index], ...updates };
      this.saveData(this.data);
      return this.data.projects[index];
    }
    return null;
  }

  public removeProject(id: string): void {
    this.data.projects = this.data.projects.filter((p) => p.id !== id);
    this.saveData(this.data);
  }

  public getSettings(): AppSettings {
    return this.data.settings;
  }

  public saveSettings(settings: Partial<AppSettings>): AppSettings {
    this.data.settings = { ...this.data.settings, ...settings };
    this.saveData(this.data);
    return this.data.settings;
  }
}
